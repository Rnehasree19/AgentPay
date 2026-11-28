import { ValidationError } from "../errors/ValidationError.js";

export function validateChatRequest(body) {
  if (!body) {
    throw new ValidationError("Request body is required.");
  }

  const { messages } = body;

  if (!messages) {
    throw new ValidationError("Messages are required.");
  }

  if (!Array.isArray(messages)) {
    throw new ValidationError("Messages must be an array.");
  }

  if (messages.length === 0) {
    throw new ValidationError("Messages array cannot be empty.");
  }

  if (messages.length > 40) {
    throw new ValidationError("Messages cannot contain more than 40 entries.");
  }

  for (const [index, message] of messages.entries()) {
    if (!message || typeof message !== "object") {
      throw new ValidationError(
        `Message at index ${index} must be an object.`
      );
    }

    if (!["user", "assistant"].includes(message.role)) {
      throw new ValidationError(
        `Message at index ${index} has an unsupported role.`
      );
    }

    if (typeof message.content !== "string" || !message.content.trim()) {
      throw new ValidationError(
        `Message at index ${index} must include non-empty string content.`
      );
    }

    if (message.content.length > 8000) {
      throw new ValidationError(
        `Message at index ${index} exceeds the 8000 character limit.`
      );
    }
  }

  return true;
}
