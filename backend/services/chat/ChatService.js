import { ShoppingIntentService } from "./ShoppingIntentService.js";
import { ShoppingResponseFormatter } from "./ShoppingResponseFormatter.js";
import { sanitizeModelResponse } from "../ai/huggingFaceService.js";
import { ExternalServiceError } from "../../errors/ExternalServiceError.js";
import { UserMemoryService } from "./UserMemoryService.js";

const ATTRIBUTE_CHANGE_PATTERN = /\b(?:change|switch|make|set|update|replace|instead|actually|different)\b|\b(?:colour|color|size)\s+(?:to|as)\b/i;\nconst GREETING_PATTERN = /^(?:hi|hello|hey|good morning|good afternoon|good evening)[!.\\s]*$/i;

function resolveContextualShoppingIntent(messages, intentService) {
  let latestUserIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "user") {
      latestUserIndex = index;
      break;
    }
  }
  if (latestUserIndex < 0) return null;

  const latestMessage = messages[latestUserIndex].content;
  const directIntent = intentService.extract(latestMessage);
  if (directIntent.isShoppingRequest) return directIntent;
  if (!ATTRIBUTE_CHANGE_PATTERN.test(latestMessage)) return null;

  for (let index = latestUserIndex - 1; index >= 0; index -= 1) {
    if (messages[index].role !== "user") continue;
    const previousIntent = intentService.extract(messages[index].content);
    if (!previousIntent.isShoppingRequest) continue;

    const previousQuery = previousIntent.query.toObject();
    const updateIntent = intentService.extract(`I want a ${previousQuery.category || previousQuery.queryText} ${latestMessage}`);
    const updatedQuery = {
      ...previousQuery,
      attributes: { ...previousQuery.attributes, ...(updateIntent.query?.attributes || {}) },
    };
    if (updateIntent.query?.maxPricePaise !== null && updateIntent.query?.maxPricePaise !== undefined) {
      updatedQuery.maxPricePaise = updateIntent.query.maxPricePaise;
    }
    return { isShoppingRequest: true, query: new previousIntent.query.constructor(updatedQuery) };
  }

  return null;
}

export class ChatService {
  constructor({ generateAIResponse, searchOrchestrator, intentService, responseFormatter, mcpClientFactory = null, memoryService = new UserMemoryService() } = {}) {
    this.generateAIResponse = generateAIResponse;
    this.searchOrchestrator = searchOrchestrator;
    this.intentService = intentService || new ShoppingIntentService();
    this.responseFormatter = responseFormatter || new ShoppingResponseFormatter();
    this.mcpClientFactory = mcpClientFactory;
    this.memoryService = memoryService;
  }

  async respond(messages, context = {}) {
    const latestUserMessage = [...messages].reverse().find((message) => message.role === "user");
    const intent = resolveContextualShoppingIntent(messages, this.intentService) || this.intentService.extract(latestUserMessage?.content || "");

    if (!intent.isShoppingRequest) {
      const memory = await this.memoryService.rememberExplicitFacts(
        context.userId || null,
        latestUserMessage?.content || ""
      );
      const trustedContext = this.memoryService.buildTrustedContext(memory);
      const modelMessages = trustedContext ? [trustedContext, ...messages] : messages;
      const content = sanitizeModelResponse(await this.generateAIResponse(modelMessages));
      if (!content || !content.trim()) {
        throw new ExternalServiceError("Unable to generate AI response.");
      }
      return { type: "chat", role: "assistant", content };
    }

    try {
      const searchResult = this.mcpClientFactory
        ? await this.searchThroughMcp(intent.query, context, latestUserMessage?.content || "")
        : await this.searchOrchestrator.search(intent.query, {
          ...context,
          originalQuery: latestUserMessage?.content || "",
        });
      return this.responseFormatter.format(searchResult);
    } catch (error) {
      return {
        type: "shopping_results",
        message: "I could not complete product search right now. Please try again later.",
        query: intent.query,
        results: [],
        sourceSummary: {
          partial: false,
          successfulSources: [],
          failedSources: [],
          metadata: { errorCode: error?.code || "PRODUCT_SEARCH_ERROR" },
          fetchedAt: new Date().toISOString(),
        },
      };
    }
  }

  async searchThroughMcp(query, context, originalQuery) {
    const mcpClient = await this.mcpClientFactory({ authenticatedUserId: context.userId || null });
    try {
      const result = await mcpClient.callTool("search_products", {
        query: query.queryText,
        originalQuery,
        minPricePaise: query.minPricePaise ?? undefined,
        maxPricePaise: query.maxPricePaise ?? undefined,
        category: query.category || undefined,
        requiredAttributes: query.attributes,
      });
      if (!result.ok) {
        throw Object.assign(new Error(result.error.message), { code: result.error.code });
      }

      return {
        query: query.toObject(),
        results: result.data.results.map((offer) => {
          const canonicalId = offer?._id ?? offer?.offerId ?? null;
          const normalizedOffer = {
            ...offer,
            _id: canonicalId,
            offerId: canonicalId,
          };

          return {
            rank: offer.rank,
            score: offer.score,
            rankingReasons: offer.rankingReasons,
            product: normalizedOffer,
            offers: [normalizedOffer],
          };
        }),
        partial: result.data.partial,
        successfulSources: result.data.successfulSources,
        failedSources: result.data.failedSources,
        fetchedAt: result.data.fetchedAt,
        persistenceAvailable: result.data.persistenceAvailable,
        metadata: { originalQuery },
      };
    } finally {
      await mcpClient.close();
    }
  }
}

export default ChatService;