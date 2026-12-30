const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the URI from the environment.
 * Throws on failure so server.js can exit with a clear message instead of
 * running an API that cannot reach its database.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));
  // MONGODB_DB (optional) overrides the database named in the URI, e.g. to use a throwaway demo database.
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    ...(process.env.MONGODB_DB ? { dbName: process.env.MONGODB_DB } : {}),
  });
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
