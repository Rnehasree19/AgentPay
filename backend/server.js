// Server startup: connects MongoDB, bootstraps the demo catalog, and starts Express.
import dns from "node:dns";

import mongoose from "mongoose";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { seedHoodieCatalog } from "./seed/hoodieCatalog.js";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const app = createApp();

async function startServer() {
  if (env.MONGODB_URI) {
    try {
      const connection = await connectDatabase();
      console.log(`[startup] MongoDB database: ${connection.database}`);

      // Idempotent upserts make this safe to run after every deployment/restart.
      // This creates the products collection so a fresh Atlas database is visible.
      const products = await seedHoodieCatalog();
      console.log(`[startup] Product catalog ready (${products.length} products).`);
    } catch (error) {
      console.error("[startup] Database initialization failed:", error.message);
      process.exit(1);
    }
  } else {
    console.warn("[startup] MONGODB_URI is missing; database-backed features are unavailable.");
  }

  const server = app.listen(env.PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${env.PORT}`);
  });

  const shutdown = async () => {
    await disconnectDatabase();
    server.close(() => {
      console.log("Server shutdown complete.");
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
