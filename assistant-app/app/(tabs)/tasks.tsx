import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, hit, radius, space } from '../../src/theme';
import { t } from '../../src/i18n/ar';
import { addTask, listTasks, Task } from '../../src/db/repos';
import { completeTask, removeTask } from '../../src/assistant/actions';
import { formatWhen } from '../../src/assistant/time';

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [text, setText] = useState('');

  const load = useCallback(async () => setTasks(await listTasks()), []);
  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!text.trim()) return;
    await addTask(text.trim());
    setText('');
    load();
  };

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        data={tasks}
        keyExtractor={(i) => i.id}
        contentContainerStyle={s.list}
        ListEmptyComponent={<Text style={s.empty}>{t.tasks.empty}</Text>}
        renderItem={({ item }) => {
          const done = item.done_at !== null;
          return (
            <Pressable
              style={s.row}
              onPress={async () => { await completeTask(item.id, !done); load(); }}
              onLongPress={() =>
                Alert.alert(t.reminders.deleteTitle, item.title, [
                  { text: t.notes.cancel, style: 'cancel' },
                  { text: t.reminders.delete, style: 'destructive', onPress: async () => { await removeTask(item.id); load(); } },
                ])
              }
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
            >
              <Ionicons
                name={done ? 'checkmark-circle' : 'ellipse-outline'}
                size={28}
                color={done ? colors.primary : colors.muted}
              />
              <View style={{ flex: 1 }}>
                <Text style={[s.title, done && s.done, item.priority >= 2 && !done && { color: colors.urgent }]}>
                  {item.title}
                </Text>
                {item.due_at ? (
                  <Text style={s.sub}>
                    {formatWhen(item.due_at)}
                    {item.repeat_rule === 'daily' || item.repeat_rule === 'weekly' ? ` · ${t.reminders[item.repeat_rule]}` : ''}
                  </Text>
                ) : null}
              </View>
              {item.has_reminder ? <Ionicons name="alarm-outline" size={20} color={colors.muted} /> : null}
            </Pressable>
          );
        }}
      />
      <View style={s.bar}>
        <TextInput
          style={s.input} value={text} onChangeText={setText} onSubmitEditing={add}
          placeholder={t.tasks.placeholder} placeholderTextColor={colors.muted} textAlign="right" returnKeyType="done"
        />
        <Pressable style={s.btn} onPress={add} accessibilityLabel={t.tasks.add}>
          <Ionicons name="add" size={26} color={colors.onPrimary} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: space.lg, gap: space.sm },
  empty: { fontFamily: fonts.regular, color: colors.muted, textAlign: 'center', marginTop: 80 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: hit + 8,
    paddingHorizontal: space.lg, backgroundColor: colors.surface, borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.line,
  },
  title: { flex: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.ink, textAlign: 'left' },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'left' },
  done: { color: colors.muted, textDecorationLine: 'line-through', fontFamily: fonts.regular },
  bar: { flexDirection: 'row', gap: space.sm, padding: space.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line },
  input: { flex: 1, height: hit, paddingHorizontal: space.lg, borderRadius: radius.input, backgroundColor: colors.bg, color: colors.ink, fontFamily: fonts.regular, fontSize: 16 },
  btn: { width: hit, height: hit, borderRadius: hit / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
