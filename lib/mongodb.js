import { MongoClient } from 'mongodb';

// Use global variables to preserve the connection across Next.js API route hot-reloads in development
if (!globalThis.mongoClient) {
  globalThis.mongoClient = null;
  globalThis.mongoConnString = null;
}

export async function connectToMongoDB(uri) {
  if (globalThis.mongoClient) {
    try {
      await globalThis.mongoClient.close();
    } catch (e) {
      console.warn("Error closing previous connection", e);
    }
  }
  globalThis.mongoConnString = uri;
  globalThis.mongoClient = new MongoClient(uri);
  await globalThis.mongoClient.connect();
  // Test the connection
  await globalThis.mongoClient.db('admin').command({ ping: 1 });
  return true;
}

export async function disconnectFromMongoDB() {
  if (globalThis.mongoClient) {
    try {
      await globalThis.mongoClient.close();
    } catch (e) {
      console.warn("Error closing connection on disconnect", e);
    }
    globalThis.mongoClient = null;
    globalThis.mongoConnString = null;
  }
  return true;
}

export function getClient() {
  return globalThis.mongoClient;
}

export function getConnectionString() {
  return globalThis.mongoConnString;
}

export function isConnected() {
  return globalThis.mongoClient !== null;
}
