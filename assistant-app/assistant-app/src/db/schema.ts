export const SCHEMA = `
-- مخطط قاعدة البيانات (SQLite + SQLCipher)
-- المفتاح يُولَّد عند أول تشغيل ويُحفظ في Keychain/Keystore
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- نسخة المخطط للترحيلات (migrations)
CREATE TABLE schema_version (
  version    INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);

-- المحادثات
CREATE TABLE conversations (
  id         TEXT PRIMARY KEY,            -- UUID
  title      TEXT,
  model      TEXT,                        -- المزود/النموذج المستخدم
  pinned     INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- الرسائل
CREATE TABLE messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content         TEXT NOT NULL,
  input_mode      TEXT NOT NULL DEFAULT 'text' CHECK (input_mode IN ('text','voice','image')),
  tokens_in       INTEGER DEFAULT 0,
  tokens_out      INTEGER DEFAULT 0,
  synced          INTEGER NOT NULL DEFAULT 1,  -- 0 = رسالة بانتظار الإنترنت
  created_at      INTEGER NOT NULL
);
CREATE INDEX idx_messages_conv ON messages(conversation_id, created_at);

-- ذاكرة المساعد (تفضيلات وحقائق عن المستخدم)
CREATE TABLE memories (
  id         TEXT PRIMARY KEY,
  kind       TEXT NOT NULL CHECK (kind IN ('preference','fact','routine')),
  content    TEXT NOT NULL,
  source_msg TEXT REFERENCES messages(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL
);

-- المهام
CREATE TABLE tasks (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  notes        TEXT,
  priority     INTEGER NOT NULL DEFAULT 0,    -- 0 عادي، 1 مهم، 2 عاجل
  due_at       INTEGER,
  done_at      INTEGER,
  created_at   INTEGER NOT NULL
);
CREATE INDEX idx_tasks_due ON tasks(done_at, due_at);

-- التذكيرات (ترتبط بإشعارات محلية)
CREATE TABLE reminders (
  id              TEXT PRIMARY KEY,
  task_id         TEXT REFERENCES tasks(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  fire_at         INTEGER NOT NULL,
  repeat_rule     TEXT,                       -- RRULE مثل FREQ=DAILY
  notification_id TEXT,                       -- معرّف الإشعار في النظام
  fired           INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_reminders_fire ON reminders(fired, fire_at);

-- الملاحظات
CREATE TABLE notes (
  id         TEXT PRIMARY KEY,
  title      TEXT,
  body       TEXT NOT NULL,
  summary    TEXT,                            -- تلخيص من الذكاء الاصطناعي
  category   TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE note_tags (
  note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag     TEXT NOT NULL,
  PRIMARY KEY (note_id, tag)
);

-- بحث نصي كامل في الملاحظات
CREATE VIRTUAL TABLE notes_fts USING fts5(
  title, body, content='notes', content_rowid='rowid'
);
CREATE TRIGGER notes_ai AFTER INSERT ON notes BEGIN
  INSERT INTO notes_fts(rowid, title, body) VALUES (new.rowid, new.title, new.body);
END;
CREATE TRIGGER notes_ad AFTER DELETE ON notes BEGIN
  INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES ('delete', old.rowid, old.title, old.body);
END;
CREATE TRIGGER notes_au AFTER UPDATE ON notes BEGIN
  INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES ('delete', old.rowid, old.title, old.body);
  INSERT INTO notes_fts(rowid, title, body) VALUES (new.rowid, new.title, new.body);
END;

-- المرفقات (صور ومستندات؛ الملف نفسه مشفر على القرص)
CREATE TABLE attachments (
  id         TEXT PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('message','note')),
  owner_id   TEXT NOT NULL,
  mime_type  TEXT NOT NULL,
  file_path  TEXT NOT NULL,
  analysis   TEXT,                            -- نتيجة تحليل الصورة
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_attach_owner ON attachments(owner_type, owner_id);

-- الإعدادات (اللغة، الصوت، النموذج الافتراضي، قفل التطبيق)
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- تتبع الاستخدام لحدود الاشتراك (نسخة محلية؛ الخادم هو المرجع)
CREATE TABLE usage_log (
  day        TEXT NOT NULL,                   -- YYYY-MM-DD
  feature    TEXT NOT NULL CHECK (feature IN ('chat','voice','vision')),
  count      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, feature)
);

INSERT INTO schema_version(version, applied_at) VALUES (1, strftime('%s','now') * 1000);
`;
