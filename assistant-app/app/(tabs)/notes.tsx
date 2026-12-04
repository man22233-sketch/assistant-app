import { useCallback, useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, hit, radius, space } from '../../src/theme';
import { t } from '../../src/i18n/ar';
import { addNote, listNotes, Note } from '../../src/db/repos';

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const load = useCallback(async () => setNotes(await listNotes(q)), [q]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!body.trim()) return;
    await addNote(title.trim(), body.trim());
    setTitle(''); setBody(''); setOpen(false);
    load();
  };

  return (
    <View style={s.root}>
      <TextInput
        style={s.search} value={q} onChangeText={setQ}
        placeholder={t.notes.search} placeholderTextColor={colors.muted} textAlign="right"
      />
      <FlatList
        data={notes}
        keyExtractor={(n) => n.id}
        contentContainerStyle={s.list}
        ListEmptyComponent={<Text style={s.empty}>{t.notes.empty}</Text>}
        renderItem={({ item }) => (
          <View style={s.card}>
            {item.title ? <Text style={s.cardTitle}>{item.title}</Text> : null}
            <Text style={s.cardBody} numberOfLines={3}>{item.body}</Text>
          </View>
        )}
      />

      {/* الزر العائم في الأسفل ضمن مدى الإبهام */}
      <Pressable style={s.fab} onPress={() => setOpen(true)} accessibilityLabel={t.notes.save}>
        <Ionicons name="add" size={30} color={colors.onPrimary} />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={s.modal}>
          <TextInput
            style={s.titleInput} value={title} onChangeText={setTitle}
            placeholder={t.notes.titleHint} placeholderTextColor={colors.muted} textAlign="right"
          />
          <TextInput
            style={s.bodyInput} value={body} onChangeText={setBody} multiline autoFocus
            placeholder={t.notes.bodyHint} placeholderTextColor={colors.muted} textAlign="right" textAlignVertical="top"
          />
          <View style={s.actions}>
            <Pressable style={[s.action, s.cancel]} onPress={() => setOpen(false)}>
              <Text style={[s.actionText, { color: colors.ink }]}>{t.notes.cancel}</Text>
            </Pressable>
            <Pressable style={[s.action, { backgroundColor: colors.primary }]} onPress={save}>
              <Text style={[s.actionText, { color: colors.onPrimary }]}>{t.notes.save}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  search: { margin: space.lg, marginBottom: 0, height: hit, paddingHorizontal: space.lg, borderRadius: radius.input, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, fontFamily: fonts.regular, fontSize: 16, color: colors.ink },
  list: { padding: space.lg, paddingBottom: 100, gap: space.sm },
  empty: { fontFamily: fonts.regular, color: colors.muted, textAlign: 'center', marginTop: 80 },
  card: { padding: space.lg, backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, gap: space.xs },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink, textAlign: 'left' },
  cardBody: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 24, color: colors.muted, textAlign: 'left' },
  fab: { position: 'absolute', bottom: space.xl, end: space.xl, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  modal: { flex: 1, backgroundColor: colors.bg, padding: space.lg, paddingTop: 56, gap: space.md },
  titleInput: { height: hit, paddingHorizontal: space.lg, borderRadius: radius.card, backgroundColor: colors.surface, fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  bodyInput: { flex: 1, padding: space.lg, borderRadius: radius.card, backgroundColor: colors.surface, fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: colors.ink },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, height: hit, borderRadius: radius.input, alignItems: 'center', justifyContent: 'center' },
  cancel: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  actionText: { fontFamily: fonts.bold, fontSize: 16 },
});
