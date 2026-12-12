import mongoose from 'mongoose';

let dbState = {
  mode: 'disconnected', // 'mongodb' | 'json-fallback'
  uri: '',
  dbName: 'crm_email_drafts',
  error: null,
};

function maskUri(uri) {
  return uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
}

export function getDbState() {
  return { ...dbState };
}

export async function connectDatabase() {
  const uri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    'mongodb://127.0.0.1:27017/crm_email_drafts';
  const allowFallback = process.env.ALLOW_JSON_FALLBACK !== 'false';
  const safeUri = maskUri(uri);
  dbState.uri = safeUri;

  try {
    await mongoose.connect(uri, {
      dbName: 'crm_email_drafts',
      serverSelectionTimeoutMS: 8000,
    });
    dbState = {
      mode: 'mongodb',
      uri: safeUri,
      dbName: mongoose.connection.name || 'crm_email_drafts',
      error: null,
    };
    console.log(`[DB] Connected to MongoDB (${dbState.dbName}): ${safeUri}`);
    return dbState;
  } catch (err) {
    if (!allowFallback) {
      dbState = {
        mode: 'disconnected',
        uri: safeUri,
        dbName: 'crm_email_drafts',
        error: err.message,
      };
      throw err;
    }

    dbState = {
      mode: 'json-fallback',
      uri: safeUri,
      dbName: 'crm_email_drafts',
      error: err.message,
    };
    console.warn(
      `[DB] MongoDB unavailable (${err.message}). Running in local JSON persistence mode (server/data/store.json).`
    );
    return dbState;
  }
}
