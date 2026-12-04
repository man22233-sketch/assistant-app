import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { t } from '../i18n/ar';

// يظهر التذكير حتى لو كان التطبيق مفتوحاً
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function setupNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: t.reminders.title,
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

async function ensurePermission() {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// يعيد معرّف الإشعار، أو null إن لم يمنح المستخدم الإذن
export async function scheduleReminder(opts: { title: string; at: Date; repeat?: 'daily' | 'weekly' }) {
  if (!(await ensurePermission())) return null;
  const T = Notifications.SchedulableTriggerInputTypes;
  const hour = opts.at.getHours();
  const minute = opts.at.getMinutes();
  // ملاحظة: التكرار يبدأ عند أول حلول لهذا الوقت، وقد يسبق تاريخ البداية إن كان بعيداً
  const trigger: Notifications.NotificationTriggerInput =
    opts.repeat === 'daily' ? { type: T.DAILY, hour, minute, channelId: 'reminders' }
    : opts.repeat === 'weekly' ? { type: T.WEEKLY, weekday: opts.at.getDay() + 1, hour, minute, channelId: 'reminders' }
    : { type: T.DATE, date: opts.at, channelId: 'reminders' };
  return Notifications.scheduleNotificationAsync({
    content: { title: t.reminders.title, body: opts.title, sound: true },
    trigger,
  });
}

export const cancelReminder = (id: string) => Notifications.cancelScheduledNotificationAsync(id);
