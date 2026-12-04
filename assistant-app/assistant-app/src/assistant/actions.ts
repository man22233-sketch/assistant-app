import { addReminder, addTask, deleteTask, reminderRows, toggleTask } from '../db/repos';
import { cancelReminder, scheduleReminder } from '../notifications';
import { t } from '../i18n/ar';
import { formatWhen } from './time';

// نفس شكل ما يتحقق منه الخادم (server/src/actions.ts)
export type Action =
  | { type: 'create_task'; title: string; due?: string; priority: 0 | 1 | 2; remind: boolean }
  | { type: 'create_reminder'; title: string; at: string; repeat?: 'daily' | 'weekly' };

export type Applied = { action: Action; taskId: string; when: number | null; scheduled: boolean; undone?: boolean };

async function applyOne(a: Action): Promise<Applied> {
  if (a.type === 'create_reminder') {
    const at = new Date(a.at);
    if (Number.isNaN(at.getTime())) throw new Error('bad date');
    const taskId = await addTask(a.title, { due_at: at.getTime() });
    const nid = await scheduleReminder({ title: a.title, at, repeat: a.repeat }).catch(() => null);
    await addReminder(taskId, a.title, at.getTime(), a.repeat ?? null, nid);
    return { action: a, taskId, when: at.getTime(), scheduled: nid !== null };
  }
  const due = a.due ? new Date(a.due) : null;
  if (due && Number.isNaN(due.getTime())) throw new Error('bad date');
  const taskId = await addTask(a.title, { due_at: due?.getTime() ?? null, priority: a.priority });
  let scheduled = false;
  if (due && a.remind && due.getTime() > Date.now()) {
    const nid = await scheduleReminder({ title: a.title, at: due }).catch(() => null);
    await addReminder(taskId, a.title, due.getTime(), null, nid);
    scheduled = nid !== null;
  }
  return { action: a, taskId, when: due?.getTime() ?? null, scheduled };
}

// إجراء فاشل لا يوقف الباقي
export async function applyActions(actions: Action[]): Promise<Applied[]> {
  const out: Applied[] = [];
  for (const a of actions) {
    try { out.push(await applyOne(a)); } catch { /* تجاهل */ }
  }
  return out;
}

export async function removeTask(id: string) {
  const ids = await deleteTask(id);
  await Promise.all(ids.map((i) => cancelReminder(i).catch(() => {})));
}
export const undoApplied = (ap: Applied) => removeTask(ap.taskId);

// إنجاز المهمة يلغي تذكيراتها لمرة واحدة فقط؛ التذكير المتكرر (كالدواء) يبقى حتى حذف المهمة
export async function completeTask(id: string, done: boolean) {
  await toggleTask(id, done);
  if (!done) return;
  for (const r of await reminderRows(id)) {
    if (!r.repeat_rule && r.notification_id) await cancelReminder(r.notification_id).catch(() => {});
  }
}

export function describeApplied(ap: Applied): string {
  const a = ap.action;
  const parts: string[] = [];
  if (ap.when) parts.push(formatWhen(ap.when));
  if (a.type === 'create_reminder' && a.repeat) parts.push(t.reminders[a.repeat]);
  const wantedNotification = a.type === 'create_reminder' || (a.type === 'create_task' && a.remind);
  if (wantedNotification && !ap.scheduled) parts.push(t.reminders.noNotify);
  return parts.join(' · ');
}
