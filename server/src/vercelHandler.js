import express from 'express';
import mongoose from 'mongoose';
import MongoStore from 'connect-mongo';
import { createApp } from './app.js';

let appPromise = null;

async function initServerlessApp() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is missing.');
  }

  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(mongoUri, {
      bufferCommands: false,
      maxPoolSize: 10,
    });
  }

  const sessionStore = MongoStore.create({
    client: mongoose.connection.getClient(),
    collectionName: 'sessions',
    ttl: 60 * 60 * 24 * 7,
  });

  return createApp({ sessionStore });
}

const wrapperApp = express();

wrapperApp.use(async (req, res, next) => {
  try {
    if (!appPromise) {
      appPromise = initServerlessApp().catch((err) => {
        appPromise = null;
        throw err;
      });
    }
    const app = await appPromise;
    return app(req, res, next);
  } catch (err) {
    console.error('[Serverless Init Error]', err);
    return res.status(500).json({
      error: 'API failed to initialize. Check server environment variables.',
    });
  }
});

export default wrapperApp;
