import { MongoClient } from 'mongodb';

let client = null;
let connectionString = null;

export async function connectToMongoDB(uri) {
  if (client) {
    await client.close();
  }
  connectionString = uri;
  client = new MongoClient(uri);
  await client.connect();
  // Test the connection
  await client.db('admin').command({ ping: 1 });
  return true;
}

export async function disconnectFromMongoDB() {
  if (client) {
    await client.close();
    client = null;
    connectionString = null;
  }
  return true;
}

export function getClient() {
  return client;
}

export function getConnectionString() {
  return connectionString;
}

export function isConnected() {
  return client !== null;
}
