import mongoose from "mongoose";

import { connectDatabase } from "../config/database.js";
import Product from "../models/Product.js";

const colors = ["Violet", "Indigo", "Blue", "Green", "Yellow", "Orange", "Red"];
const sizes = ["S", "M", "L", "XL"];

// Individual image per colour. These are served by Vite/Express from frontend/public.
const colorImages = Object.fromEntries(
  colors.map((color) => [color, `/images/hoodies/${color.toLowerCase()}.svg`])
);

// Store each colour as an explicit variant so search can retrieve its image and sizes directly.
const variants = colors.map((color) => ({
  color,
  imageUrl: colorImages[color],
  sizes,
  stock: { S: 10, M: 10, L: 10, XL: 10 },
}));

const legacySeedSlugs = [
  "northline-oversized-hoodie",
  "harbor-zip-hoodie",
  "summit-fleece-hoodie",
  "drift-crew-hoodie",
  "aster-pullover-hoodie",
  "basalt-heavyweight-hoodie",
  "morrow-performance-hoodie",
  "hollowstone-stadium-hoodie",
  "cinder-utility-hoodie",
  "ridge-thermal-hoodie",
  "ember-knit-hoodie",
  "juniper-rain-hoodie",
  "slate-canvas-hoodie",
];

const hoodie = {
  title: "VIBGYOR Classic Hoodie",
  brand: "AgentPay",
  category: "hoodie",
  description: "A comfortable everyday pullover hoodie available in all seven VIBGYOR colours and four standard sizes.",
  pricePaise: 289900,
  currency: "INR",
  rating: 4.8,
  reviewCount: 120,
  availability: "in_stock",
  sizes,
  colors,
  variants,
  stock: { S: 10, M: 10, L: 10, XL: 10 },
  material: "cotton fleece",
  tags: ["vibgyor", "hoodie", "cotton", "pullover", "rainbow"],
  slug: "vibgyor-classic-hoodie",
  canonicalKey: "vibgyor-classic-hoodie",
  url: "https://shop.agentpay.local/products/vibgyor-classic-hoodie",
  imageUrl: colorImages.Violet,
  attributes: {
    fit: "regular",
    fabric: "cotton fleece",
    colorImages,
    stockNote: "Demo stock values; replace with actual inventory before accepting live orders.",
  },
  active: true,
};

export async function seedHoodieCatalog() {
  await connectDatabase();

  // Remove only the 13 known demo-seed hoodie records; preserve unrelated products.
  const removed = await Product.deleteMany({
    $or: [
      { slug: { $in: legacySeedSlugs } },
      { canonicalKey: { $in: legacySeedSlugs } },
    ],
  });

  const saved = await Product.findOneAndUpdate(
    { canonicalKey: hoodie.canonicalKey },
    { $set: hoodie },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  console.log(
    `VIBGYOR catalog ready: 1 product, ${colors.length} colours, ${sizes.length} sizes. Removed ${removed.deletedCount} legacy demo products.`
  );
  return [saved];
}

export default seedHoodieCatalog;

if (import.meta.url === `file://${process.argv[1]}`) {
  seedHoodieCatalog()
    .then(() => mongoose.disconnect())
    .catch((error) => {
      console.error("Hoodie catalog seed failed:", error.message);
      mongoose.disconnect();
      process.exit(1);
    });
}
