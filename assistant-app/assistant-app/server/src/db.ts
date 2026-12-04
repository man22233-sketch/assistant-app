import Database from 'better-sqlite3';

const db = new Database(process.env.DB_PATH ?? 'proxy.db');
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS usage (
  device_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (device_id, day)
)`);

const get = db.prepare('SELECT count FROM usage WHERE device_id=? AND day=?');
const inc = db.prepare(
  'INSERT INTO usage(device_id,day,count) VALUES(?,?,1) ON CONFLICT(device_id,day) DO UPDATE SET count=count+1'
);

// عملية ذرّية: تتحقق من الحد ثم تزيد العدّاد
export const tryConsume = db.transaction((id: string, day: string, max: number) => {
  const r = get.get(id, day) as { count: number } | undefined;
  if (r && r.count >= max) return false;
  inc.run(id, day);
  return true;
});
