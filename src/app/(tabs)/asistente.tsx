import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Caption, Callout, Chip, Headline, Icon, IconBadge, Notice, Title } from '../../components/ui';
import { AssistantReply, askAssistant } from '../../features/assistant/api';
import { INTENTS } from '../../features/assistant/intents';
import { META } from '../../lib/codigo';
import { elevation, font, radius, space, type, useTheme } from '../../lib/theme';

interface UiMessage { id: string; role: 'user' | 'assistant'; text: string; reply?: AssistantReply; }

const STORE_KEY = 'assistant-chat-v1';
const MAX_STORED = 30;
const uid = () => Math.random().toString(36).slice(2, 10);

export default function Asistente() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const fechaCodigo = META.actualizado?.split('-').reverse().join('/') ?? null;
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [restored, setRestored] = useState(false);
  const lastQ = useRef<string | null>(null);
  const lastQuestion = useRef<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORE_KEY).then((raw) => { if (raw) setMessages(JSON.parse(raw)); }).finally(() => setRestored(true));
  }, []);
  useEffect(() => {
    if (restored) AsyncStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-MAX_STORED))).catch(() => {});
  }, [messages, restored]);

  const send = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;
    const next: UiMessage[] = [...messages, { id: uid(), role: 'user', text: clean }];
    setMessages(next);
    setInput('');
    setLoading(true);
    const reply = await askAssistant(
      next.slice(-8).map((m) => ({ role: m.role, content: m.text })),
      lastQuestion.current,
    );
    lastQuestion.current = reply.pregunta ?? null;
    setMessages([...next, { id: uid(), role: 'assistant', text: reply.respuesta, reply }]);
    setLoading(false);
  }, [messages, loading]);

  // Preguntas que llegan desde otras pantallas (ficha de una cámara, un artículo)
  useEffect(() => {
    if (restored && q && q !== lastQ.current) {
      lastQ.current = q;
      send(q);
      router.setParams({ q: undefined });
    }
  }, [q, restored, send, router]);

  const empty = messages.length === 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* Encabezado */}
      <View style={{
        paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.md,
        flexDirection: 'row', alignItems: 'center', gap: space.md,
      }}>
        <IconBadge name="sparkles" color={t.onBrand} background={t.brand} size={40} />
        <View style={{ flex: 1 }}>
          <Title>Asistente</Title>
          <Caption muted>Basado en el Código Nacional de Tránsito · sin conexión</Caption>
        </View>
        {!empty && (
          <HeaderButton icon="create-outline" label="Nueva conversación"
            onPress={() => { setMessages([]); lastQuestion.current = null; }} />
        )}
        <HeaderButton icon="book-outline" label="Ver el Código de Tránsito" onPress={() => router.push('/codigo')} />
      </View>

      <ScrollView ref={scroll} contentContainerStyle={{ padding: space.xl, paddingTop: space.sm, gap: space.md }}
        keyboardShouldPersistTaps="handled" onContentSizeChange={() => {
          // Al vaciar la conversación, vuelve arriba para no tapar el aviso.
          if (empty) scroll.current?.scrollTo({ y: 0, animated: false });
          else scroll.current?.scrollToEnd({ animated: true });
        }}>
        {META.sample && <Notice tone="warn">Texto de prueba; no es la ley.</Notice>}
        {META.historico && (
          <Notice tone="warn">Texto histórico consolidado al {fechaCodigo}. No incluye la Ley 1383 de 2010 ni reformas posteriores; no es la norma vigente.</Notice>
        )}
        {empty ? (
          <Welcome onPick={send} />
        ) : (
          messages.map((m) => (
            <Bubble key={m.id} message={m} onFollowUp={send} onOpenArticle={(n) => router.push(`/codigo/${encodeURIComponent(n)}`)} />
          ))
        )}
        {loading && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md }}>
            <ActivityIndicator color={t.brand} />
            <Caption muted>Buscando en el Código…</Caption>
          </View>
        )}
      </ScrollView>

      {/* Escribir */}
      <View style={{
        paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: insets.bottom > 0 ? space.sm : space.md,
        backgroundColor: t.card, borderTopWidth: 1, borderTopColor: t.line,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
          <TextInput value={input} onChangeText={setInput} placeholder="Pregunta o cuéntame qué te pasó"
            placeholderTextColor={t.inkMuted} multiline maxLength={800} editable={!loading}
            style={{
              flex: 1, maxHeight: 120, minHeight: 48, backgroundColor: t.bg, borderRadius: 24, paddingHorizontal: space.lg,
              paddingTop: 13, paddingBottom: 13, color: t.ink, fontFamily: font.regular, fontSize: 16,
            }} />
          <Pressable onPress={() => send(input)} disabled={!input.trim() || loading} accessibilityRole="button" accessibilityLabel="Enviar"
            style={{
              width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
              backgroundColor: input.trim() && !loading ? t.brand : t.line,
            }}>
            <Icon name="arrow-up" size={22} color={input.trim() && !loading ? t.onBrand : t.inkMuted} />
          </Pressable>
        </View>
        <Caption muted style={{ textAlign: 'center', marginTop: space.xs }}>Orientación informativa, no es asesoría legal.</Caption>
      </View>
    </KeyboardAvoidingView>
  );
}

function HeaderButton({ icon, label, onPress }: { icon: 'create-outline' | 'book-outline'; label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={[{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }, elevation(t)]}>
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

function Welcome({ onPick }: { onPick: (prompt: string) => void }) {
  const t = useTheme();
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ paddingTop: space.lg }}>
        <Text style={[type.largeTitle, { color: t.ink }]}>¿En qué te ayudo?</Text>
        <Callout muted style={{ marginTop: space.sm }}>
          Pregunta por el Código de Tránsito o cuéntame qué te pasó, y te guío paso a paso con los artículos que aplican.
        </Callout>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        {INTENTS.map((it) => (
          <Pressable key={it.label} onPress={() => onPick(it.prompt)} accessibilityRole="button"
            style={({ pressed }) => [{
              width: '47.5%', backgroundColor: t.card, borderRadius: radius.card, padding: space.lg, gap: space.md,
              borderWidth: 1, borderColor: t.line, minHeight: 112, opacity: pressed ? 0.85 : 1,
            }, elevation(t)]}>
            <IconBadge name={it.icon} color={t.brand} background={t.brandSoft} size={40} />
            <Text style={[type.headline, { color: t.ink }]}>{it.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Bubble({
  message, onFollowUp, onOpenArticle,
}: { message: UiMessage; onFollowUp: (q: string) => void; onOpenArticle: (numero: string) => void }) {
  const t = useTheme();

  if (message.role === 'user') {
    return (
      <View style={{ alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: t.brand, borderRadius: 20, borderBottomRightRadius: 6, padding: space.md, paddingHorizontal: space.lg }}>
        <Text style={[type.body, { color: t.onBrand }]}>{message.text}</Text>
      </View>
    );
  }

  const r = message.reply;
  if (!r || !r.ok) {
    return <Notice tone={r?.codigo === 'limite_diario' || r?.codigo === 'sin_datos' ? 'info' : 'warn'}>{message.text}</Notice>;
  }

  return (
    <View style={[{
      alignSelf: 'flex-start', maxWidth: '94%', backgroundColor: t.card, borderRadius: 20, borderBottomLeftRadius: 6,
      padding: space.lg, gap: space.md, borderWidth: 1, borderColor: t.line,
    }, elevation(t)]}>
      <Text style={[type.body, { color: t.ink }]}>{r.respuesta}</Text>

      {r.pasos.length > 0 && (
        <View style={{ gap: space.sm }}>
          <Headline>Qué hacer</Headline>
          {r.pasos.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: t.brandSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                <Text style={[type.label, { color: t.brand }]}>{i + 1}</Text>
              </View>
              <Text style={[type.callout, { color: t.ink, flex: 1 }]}>{p}</Text>
            </View>
          ))}
        </View>
      )}

      {r.necesita_abogado && (
        <Notice tone="warn">Por la gravedad o lo que está en juego, consulta a un abogado o a la autoridad de tránsito.</Notice>
      )}

      {r.articulos.length > 0 && (
        <View style={{ gap: space.sm }}>
          <Caption muted>Artículos en los que me apoyo</Caption>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {r.articulos.map((a) => (
              <Chip key={a.numero} icon="book-outline" label={`Art. ${a.numero}`} selected={false} onPress={() => onOpenArticle(a.numero)} />
            ))}
          </View>
        </View>
      )}

      {r.seguimientos.length > 0 && (
        <View style={{ gap: space.sm }}>
          <Caption muted>Podrías preguntar</Caption>
          {r.seguimientos.map((s) => (
            <Pressable key={s} onPress={() => onFollowUp(s)} accessibilityRole="button"
              style={{ borderWidth: 1, borderColor: t.line, borderRadius: 14, paddingVertical: space.sm, paddingHorizontal: space.md, backgroundColor: t.bg }}>
              <Text style={[type.callout, { color: t.brand }]}>{s}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {r.fuente && (
        <Caption muted>
          Fuente: {r.fuente.ley}{r.fuente.actualizado ? `, consolidada al ${r.fuente.actualizado.split('-').reverse().join('/')}` : ''}. Puede no incluir reformas recientes.
        </Caption>
      )}
    </View>
  );
}
