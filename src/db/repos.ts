import { getDb, uid, now } from './index';

export type Message = { id: string; role: 'user' | 'assistant'; content: string; created_at: number };
export type Task = { id: string; title: string; priority: number; due_at: number | null; done_at: number | null };
export type Note = { id: string; title: string | null; body: string; updated_at: number };

// ---------- المحادثة ----------
export async function currentConversationId(): Promise<string> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM conversations ORDER BY updated_at DESC LIMIT 1'
  );
  if (row) return row.id;
  const id = uid();
  await db.runAsync(
    'INSERT INTO conversations(id,created_at,updated_at) VALUES(?,?,?)',
    [id, now(), now()]
  );
  return id;
}

export async function listMessages(convId: string): Promise<Message[]> {
  const db = await getDb();
  return db.getAllAsync<Message>(
    'SELECT id,role,content,created_at FROM messages WHERE conversation_id=? ORDER BY created_at DESC LIMIT 200',
    [convId]
  );
}

export async function addMessage(convId: string, role: 'user' | 'assistant', content: string): Promise<Message> {
  const db = await getDb();
  const m = { id: uid(), role, content, created_at: now() };
  await db.runAsync(
    'INSERT INTO messages(id,conversation_id,role,content,created_at) VALUES(?,?,?,?,?)',
    [m.id, convId, role, content, m.created_at]
  );
  await db.runAsync('UPDATE conversations SET updated_at=? WHERE id=?', [now(), convId]);
  return m;
}

// ---------- المهام ----------
export async function listTasks(): Promise<Task[]> {
  const db = await getDb();
  return db.getAllAsync<Task>(
    `SELECT id,title,priority,due_at,done_at FROM tasks
     ORDER BY (done_at IS NOT NULL), priority DESC, created_at DESC`
  );
}
export async function addTask(title: string) {
  const db = await getDb();
  await db.runAsync('INSERT INTO tasks(id,title,created_at) VALUES(?,?,?)', [uid(), title, now()]);
}
export async function toggleTask(id: string, done: boolean) {
  const db = await getDb();
  await db.runAsync('UPDATE tasks SET done_at=? WHERE id=?', [done ? now() : null, id]);
}

// ---------- الملاحظات ----------
export async function listNotes(q: string): Promise<Note[]> {
  const db = await getDb();
  if (!q.trim()) {
    return db.getAllAsync<Note>('SELECT id,title,body,updated_at FROM notes ORDER BY updated_at DESC');
  }
  const term = q.trim().replace(/["']/g, '') + '*';
  return db.getAllAsync<Note>(
    `SELECT n.id,n.title,n.body,n.updated_at FROM notes n
     JOIN notes_fts f ON f.rowid = n.rowid
     WHERE notes_fts MATCH ? ORDER BY n.updated_at DESC`,
    [term]
  );
}
export async function addNote(title: string, body: string) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO notes(id,title,body,created_at,updated_at) VALUES(?,?,?,?,?)',
    [uid(), title || null, body, now(), now()]
  );
}

// ---------- الإعدادات ----------
export async function getSetting(key: string, fallback: string): Promise<string> {
  const db = await getDb();
  const r = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key=?', [key]);
  return r?.value ?? fallback;
}
export async function setSetting(key: string, value: string) {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)', [key, value]);
}
