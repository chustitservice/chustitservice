import { MongoClient, type Db } from 'mongodb';
import type { Env } from './env';

/**
 * Serverless muhitda har chaqiruvda yangi ulanish ochmaslik uchun
 * klient global oʻzgaruvchida saqlanadi.
 */
const g = globalThis as unknown as { __mongo?: { uri: string; client: Promise<MongoClient> } };

export function hasDb(env: Env) {
  return Boolean(env.MONGODB_URI);
}

export async function getDb(env: Env): Promise<Db> {
  const uri = env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI sozlanmagan');
  if (!g.__mongo || g.__mongo.uri !== uri) {
    const client = new MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    g.__mongo = { uri, client: client.connect() };
    g.__mongo.client.catch(() => { g.__mongo = undefined; });
  }
  const client = await g.__mongo.client;
  const db = client.db(env.MONGODB_DB || 'chust_it');
  await ensureIndexes(db);
  return db;
}

let indexed = false;
async function ensureIndexes(db: Db) {
  if (indexed) return;
  indexed = true;
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('items').createIndex({ collection: 1, order: 1 }),
    db.collection('leads').createIndex({ createdAt: -1 }),
    db.collection('leads').createIndex({ status: 1, createdAt: -1 }),
    db.collection('leads').createIndex({ ref: 1 }, { unique: true }),
    db.collection('media').createIndex({ createdAt: -1 }),
    db.collection('activity').createIndex({ at: -1 }),
    db.collection('certificates').createIndex({ number: 1 }, { unique: true }),
    db.collection('certificates').createIndex({ createdAt: -1 }),
    db.collection('certificates').createIndex({ code: 1 }, { unique: true }),
    db.collection('certificates').createIndex({ studentId: 1 }),
    db.collection('students').createIndex({ nameKey: 1 }),
    db.collection('students').createIndex({ createdAt: -1 }),
  ]).catch(() => { indexed = false; });
}
