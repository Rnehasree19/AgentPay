import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import ProductOffer from "../models/ProductOffer.js";
import ProductSource from "../models/ProductSource.js";
import Search from "../models/Search.js";
import SearchResult from "../models/SearchResult.js";

const router = express.Router();

async function inspectCollection(model, filter = {}) {
  try {
    return {
      available: Boolean(model.collection),
      count: await model.countDocuments(filter).maxTimeMS(5000),
      error: null,
    };
  } catch (error) {
    return {
      available: Boolean(model.collection),
      count: null,
      error: {
        name: error?.name || "Error",
        code: error?.code || null,
        message: String(error?.message || "Database operation failed").slice(0, 300),
      },
    };
  }
}

// Read-only diagnostics. This endpoint never inserts, updates, or deletes records.
router.get("/catalog", async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      database: { connected: false, readyState: mongoose.connection.readyState },
    });
  }

  try {
    const [allProducts, activeHoodies, offers, sources, searches, searchResults, products] =
      await Promise.all([
        inspectCollection(Product),
        inspectCollection(Product, { active: true, category: "hoodie" }),
        inspectCollection(ProductOffer),
        inspectCollection(ProductSource),
        inspectCollection(Search),
        inspectCollection(SearchResult),
        Product.find({ active: true, category: "hoodie" })
          .select("title slug category active colors sizes variants imageUrl")
          .limit(10)
          .lean()
          .maxTimeMS(5000),
      ]);

    return res.json({
      success: true,
      database: { connected: true, readyState: mongoose.connection.readyState, name: mongoose.connection.name },
      collections: {
        products: allProducts,
        activeHoodies,
        productOffers: offers,
        productSources: sources,
        searches,
        searchResults,
      },
      sampleProducts: products.map((product) => ({
        title: product.title,
        slug: product.slug,
        category: product.category,
        active: product.active,
        colors: product.colors,
        sizes: product.sizes,
        variantCount: Array.isArray(product.variants) ? product.variants.length : 0,
        variants: (Array.isArray(product.variants) ? product.variants : []).map((variant) => ({
          color: variant.color,
          sizes: variant.sizes,
          hasImage: Boolean(variant.imageUrl),
        })),
        hasImage: Boolean(product.imageUrl),
      })),
      note: "Read-only diagnostic; no database records were changed.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: {
        name: error?.name || "Error",
        code: error?.code || null,
        message: String(error?.message || "Diagnostic query failed").slice(0, 300),
      },
    });
  }
});

export default router;
