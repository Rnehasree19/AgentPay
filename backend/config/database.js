// Database config: connects and tracks MongoDB status for the backend.
import mongoose from "mongoose";

import { env } from "./env.js";

export const databaseConfig = {
  enabled: Boolean(env.MONGODB_URI),
  uri: env.MONGODB_URI || null,
  name: env.MONGODB_DB_NAME,
};

let isConnected = false;

export async function connectDatabase() {
  if (!databaseConfig.uri) {
    return {
      connected: false,
      status: "not-configured",
      database: null,
    };
  }

  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return {
      connected: true,
      status: "connected",
      database: mongoose.connection.name,
    };
  }

  try {
    await mongoose.connect(databaseConfig.uri, {
      dbName: databaseConfig.name,
      serverSelectionTimeoutMS: 10000,
    });

    isConnected = true;

    console.log("[database] MongoDB connected", {
      database: mongoose.connection.name,
      host: mongoose.connection.host,
    });

    return {
      connected: true,
      status: "connected",
      database: mongoose.connection.name,
    };
  } catch (error) {
    isConnected = false;
    throw new Error(`MongoDB connection failed: ${error.message}`);
  }
}

export function isDatabaseConnected() {
  return isConnected || mongoose.connection.readyState === 1;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  isConnected = false;
}
