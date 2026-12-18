import mongoose from "mongoose";

import { connectDatabase } from "../config/database.js";
import Product from "../models/Product.js";

const sizes = ["S", "M", "L", "XL"];
const colors = ["Violet", "Indigo", "Blue", "Green", "Yellow", "Orange", "Red"];
const imageBase = "https://raw.githubusercontent.com/Rnehasree19/AgentPay/main/frontend/public/images/hoodies";
const colorImages = {
  Violet: `${imageBase}/violet.svg`,
  Indigo: `${imageBase}/indigo.svg`,
  Blue: `${imageBase}/blue.svg`,
  Green: `${imageBase}/green.svg`,
  Yellow: `${imageBase}/yellow.svg`,
  Orange: `${imageBase}/orange.svg`,
  Red: `${imageBase}/red.svg`,
};

const canonicalKey = "agentpay-vibgyor-classic-hoodie";
const legacyHoodieKeys = [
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
  description: "A soft, everyday pullover hoodie available in all seven VIBGYOR colours and four standard sizes.",
  pricePaise: 289900,
  currency: "INR",
  rating: 4.8,
  reviewCount: 120,
  availability: "in_stock",
  sizes,
  colors,
  stock: { S: 10, M: 10, L: 10, XL: 10 },
  material: "cotton fleece",
  tags: ["vibgyor", "hoodie", "pullover", "cotton fleece", "everyday"],
  slug: "vibgyor-classic-hoodie",
  url: "https://shop.agentpay.local/products/vibgyor-classic-hoodie",
  imageUrl: colorImages.Violet,
  attributes: {
    fit: "regular",
    fabric: "cotton fleece",
    sleeve: "long sleeve",
    sizes,
    colors,
    colorImages,
  },
  active: true,
};

export async function seedHoodieCatalog() {
  await connectDatabase();

  // Remove only the 13 legacy demo hoodie records; unrelated products remain untouched.
  const removed = await Product.deleteMany({
    category: "hoodie",
    canonicalKey: { $in: legacyHoodieKeys },
  });

  const saved = await Product.findOneAndUpdate(
    { canonicalKey },
    {
      ...hoodie,
      canonicalKey,
      category: "hoodie",
      active: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
  );

  console.log(`Hoodie catalog replaced: removed ${removed.deletedCount} legacy items; active VIBGYOR product is "${saved.title}".`);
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
