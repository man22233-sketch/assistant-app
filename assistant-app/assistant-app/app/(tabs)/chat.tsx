import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, hit, radius, space } from '../../src/theme';
import { t } from '../../src/i18n/ar';
import { addMessage, currentConversationId, listMessages, Message } from '../../src/db/repos';
import { askAssistant, Image } from '../../src/llm/client';
import { applyActions, Applied, describeApplied, undoApplied } from '../../src/assistant/actions';
import { useDictation, speak } from '../../src/voice/speech';
import { pickImage } from '../../src/vision/pick';
import { getSetting } from '../../src/db/repos';

export default function Chat() {
  const router = useRouter();
  const [applied, setApplied] = useState<Record<string, Applied[]>>({}); // بطاقات الإجراءات تحت رد المساعد
  const [convId, setConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]); // الأحدث أولاً (قائمة معكوسة)
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<Image | null>(null);
  const { listening, toggle: toggleMic } = useDictation(setText);

  const addPhoto = () =>
    Alert.alert(t.chat.photo, undefined, [
      { text: t.chat.camera, onPress: async () => setPendingImage(await pickImage('camera')) },
      { text: t.chat.library, onPress: async () => setPendingImage(await pickImage('library')) },
      { text: t.notes.cancel, style: 'cancel' },
    ]);
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    (async () => {
      const id = await currentConversationId();
      setConvId(id);
      setMessages(await listMessages(id));
    })();
  }, []);

  const send = useCallback(async () => {
    const content = text.trim() || (pendingImage ? t.chat.imageDefault : '');
    if (!content || !convId || busy) return;
    setText('');
    setError(null);
    setBusy(true);
    const userMsg = await addMessage(convId, 'user', content);
    setMessages((m) => [userMsg, ...m]);
    try {
      // السجل بترتيب زمني عادي للنموذج
      const history = [userMsg, ...messages].reverse().map(({ role, content }) => ({ role, content }));
      const { reply, actions } = await askAssistant(history, pendingImage ?? undefined);
      setPendingImage(null);
      const botMsg = await addMessage(convId, 'assistant', reply);
      setMessages((m) => [botMsg, ...m]);
      if (actions.length) {
        const done = await applyActions(actions);
        if (done.length) setApplied((a) => ({ ...a, [botMsg.id]: done }));
      }
      if ((await getSetting('voice_reply', '0')) === '1') speak(reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.chat.error);
      if ((e as { code?: string })?.code === 'LIMIT') router.push('/paywall');
    } finally {
      setBusy(false);
    }
  }, [text, convId, busy, messages, pendingImage]);

  const undo = async (msgId: string, i: number) => {
    const ap = applied[msgId]?.[i];
    if (!ap) return;
    await undoApplied(ap);
    setApplied((a) => ({ ...a, [msgId]: a[msgId].map((x, j) => (j === i ? { ...x, undone: true } : x)) }));
  };

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <FlatList
        ref={listRef}
        data={messages}
        inverted
        keyExtractor={(m) => m.id}
        contentContainerStyle={s.list}
        ListEmptyComponent={
          // القائمة معكوسة فنعكس العنصر الفارغ ليظهر معتدلاً
          <Text style={[s.empty, { transform: [{ scaleY: -1 }] }]}>{t.chat.empty}</Text>
        }
        ListHeaderComponent={error ? <Text style={s.error}>{error}</Text> : null}
        renderItem={({ item }) => (
          <View style={s.wrap}>
            <View style={[s.bubble, item.role === 'user' ? s.user : s.bot]}>
              <Text style={[s.msg, item.role === 'user' && { color: colors.onPrimary }]} selectable>
                {item.content}
              </Text>
            </View>
            {(applied[item.id] ?? []).map((ap, i) => (
              <View key={i} style={s.card}>
                <Ionicons
                  name={ap.action.type === 'create_reminder' ? 'alarm-outline' : 'checkmark-circle-outline'}
                  size={22}
                  color={ap.undone ? colors.muted : colors.primary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[s.cardTitle, ap.undone && { color: colors.muted }]}>{ap.action.title}</Text>
                  <Text style={s.cardSub}>{ap.undone ? t.reminders.undone : describeApplied(ap)}</Text>
                </View>
                {!ap.undone && (
                  <Pressable style={s.undoBtn} onPress={() => undo(item.id, i)}>
                    <Text style={s.undoText}>{t.reminders.undo}</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        )}
      />

      <View style={s.bar}>
        <Pressable style={s.iconBtn} onPress={addPhoto} accessibilityLabel={t.chat.photo}>
          <Ionicons name={pendingImage ? 'image' : 'camera-outline'} size={26} color={pendingImage ? colors.primary : colors.muted} />
        </Pressable>
        <TextInput
          style={s.input}
          value={text}
          onChangeText={setText}
          placeholder={t.chat.placeholder}
          placeholderTextColor={colors.muted}
          multiline
          textAlign="right"
        />
        {text.trim() || pendingImage ? (
          <Pressable style={s.btn} onPress={send} accessibilityLabel={t.chat.send} disabled={busy}>
            <Ionicons name="arrow-up" size={22} color={colors.onPrimary} />
          </Pressable>
        ) : (
          <Pressable style={[s.btn, listening && { backgroundColor: colors.urgent }]} onPress={toggleMic} accessibilityLabel={t.chat.mic}>
            <Ionicons name={listening ? 'stop' : 'mic'} size={22} color={colors.onPrimary} />
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  list: { padding: space.lg, gap: space.sm },
  empty: { fontFamily: fonts.regular, color: colors.muted, textAlign: 'center', marginTop: 80 },
  error: { fontFamily: fonts.medium, color: colors.urgent, textAlign: 'center', marginBottom: space.sm },
  wrap: { gap: space.xs },
  card: {
    alignSelf: 'flex-end', maxWidth: '88%', flexDirection: 'row', alignItems: 'center', gap: space.sm,
    paddingStart: space.md, backgroundColor: colors.surface, borderRadius: radius.card,
    borderWidth: 1, borderColor: colors.line,
  },
  cardTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink, textAlign: 'left' },
  cardSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, textAlign: 'left' },
  undoBtn: { minHeight: hit, paddingHorizontal: space.md, justifyContent: 'center' },
  undoText: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  bubble: { maxWidth: '82%', paddingVertical: space.sm + 2, paddingHorizontal: space.md + 2, borderRadius: radius.bubble },
  // start/end تنعكس تلقائياً مع RTL
  user: { alignSelf: 'flex-start', backgroundColor: colors.primary },
  bot: { alignSelf: 'flex-end', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  msg: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: colors.ink, textAlign: 'left' },
  bar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: space.sm,
    padding: space.md, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line,
  },
  input: {
    flex: 1, minHeight: hit, maxHeight: 140, paddingHorizontal: space.lg, paddingVertical: space.md,
    borderRadius: radius.input, backgroundColor: colors.bg, color: colors.ink,
    fontFamily: fonts.regular, fontSize: 16,
  },
  iconBtn: { width: hit, height: hit, alignItems: 'center', justifyContent: 'center' },
  btn: { width: hit, height: hit, borderRadius: hit / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
