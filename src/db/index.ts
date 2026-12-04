import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { SCHEMA } from './schema';

let _db: SQLite.SQLiteDatabase | null = null;

export async function getDb() {
  if (_db) return _db;
  const db = await SQLite.openDatabaseAsync('assistant.db');
  // المرحلة 4: PRAGMA key من Keychain/Keystore لتفعيل SQLCipher
  const has = await db.getFirstAsync(
    "SELECT name FROM sqlite_master WHERE name='schema_version'"
  );
  if (!has) await db.execAsync(SCHEMA);
  _db = db;
  return db;
}

export const uid = () => Crypto.randomUUID();
export const now = () => Date.now();
