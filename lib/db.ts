import mongoose from "mongoose";

// Cache the connection across hot reloads / serverless invocations.
type MongoCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalForMongo = globalThis as unknown as { _mongo?: MongoCache };
const cache: MongoCache = globalForMongo._mongo ?? (globalForMongo._mongo = { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { bufferCommands: false });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}
