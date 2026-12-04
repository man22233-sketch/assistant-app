import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { SCHEMA } from './schema';

const DB_NAME = 'assistant.db';
let _db: SQLite.SQLiteDatabase | null = null;

// مفتاح عشوائي 256 بت يُولَّد مرة واحدة ويُحفظ في Keychain/Keystore
async function dbKey() {
  let k = await SecureStore.getItemAsync('db_key');
  if (!k) {
    k = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
    await SecureStore.setItemAsync('db_key', k, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  }
  return k;
}

async function open(key: string) {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(`PRAGMA key = "x'${key}'";`); // صيغة المفتاح الخام في SQLCipher
  await db.getFirstAsync('SELECT count(*) FROM sqlite_master'); // يفشل إذا كان المفتاح لا يطابق الملف
  await db.execAsync('PRAGMA foreign_keys = ON;'); // الإعداد لكل اتصال، فلا يكفي وضعه في المخطط
  return db;
}

export async function getDb() {
  if (_db) return _db;
  const key = await dbKey();
  let db: SQLite.SQLiteDatabase;
  try {
    db = await open(key);
  } catch {
    // ملف قديم غير مشفر أو بمفتاح مفقود (مثل استعادة نسخة احتياطية على جهاز آخر).
    // نعيد إنشاء القاعدة بدل تعطيل التطبيق، وبياناتها المحلية القديمة تُفقد.
    await SQLite.deleteDatabaseAsync(DB_NAME);
    db = await open(key);
  }
  const has = await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name='schema_version'");
  if (!has) await db.execAsync(SCHEMA);
  _db = db;
  return db;
}

export const uid = () => Crypto.randomUUID();
export const now = () => Date.now();
