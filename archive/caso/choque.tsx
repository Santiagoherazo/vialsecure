import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { Body, Button, Display, Field, Notice, Screen, Section } from '../../components/ui';
import { CHOQUE_ITEMS, CHOQUE_TAXI_ITEM } from '../../content/choque';
import { createCase, quietLocation } from '../../lib/cases';
import { useSession } from '../../lib/session';
import { font, type, useTheme } from '../../lib/theme';

const KEY = 'checklist-choque-v1';

// El checklist vive en el teléfono (AsyncStorage) y su contenido va dentro de
// la app: funciona aunque no haya señal justo después de un choque.
export default function Choque() {
  const t = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const items = profile?.driver_type === 'taxista' ? [CHOQUE_TAXI_ITEM, ...CHOQUE_ITEMS] : CHOQUE_ITEMS;
  const count = items.filter((i) => done[i.id]).length;

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => { if (raw) setDone(JSON.parse(raw)); });
  }, []);

  function toggle(id: string) {
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next));
  }

  async function report() {
    setBusy(true);
    try {
      const checked = items.filter((i) => done[i.id]).map((i) => `- ${i.text}`).join('\n');
      const loc = await quietLocation();
      const res = await createCase({
        caseType: 'choque',
        description: `${notes.trim()}\n\nPasos hechos:\n${checked || '(ninguno marcado)'}`.trim(),
        ...loc,
      });
      await AsyncStorage.removeItem(KEY);
      router.replace(`/caso/${res.id}`);
    } catch {
      Alert.alert(
        'No pudimos enviar el caso',
        'Tu lista sigue guardada en el teléfono. Inténtalo de nuevo cuando tengas señal.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Display>{count} de {items.length}</Display>
      <Body muted>pasos hechos. Se guardan en tu teléfono, aunque no tengas internet.</Body>

      <Notice tone="danger" title="¿Hay heridos o peligro?"
        action={<Button title="Llamar al 123" variant="danger" onPress={() => Linking.openURL('tel:123')} />}>
        Llama primero a emergencias. Lo demás puede esperar.
      </Notice>

      <Section>
        {items.map((i) => (
          <Pressable key={i.id} onPress={() => toggle(i.id)} accessibilityRole="checkbox"
            accessibilityState={{ checked: !!done[i.id] }}
            style={{
              flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 64, paddingVertical: 12,
              borderBottomWidth: 1, borderBottomColor: t.line,
            }}>
            <View style={{
              width: 30, height: 30, borderRadius: 8, borderWidth: 2, borderColor: t.ink,
              backgroundColor: done[i.id] ? t.accent : 'transparent', alignItems: 'center', justifyContent: 'center',
            }}>
              {done[i.id] ? <Text style={{ color: t.onAccent, fontFamily: font.bodyStrong, fontSize: 18 }}>✓</Text> : null}
            </View>
            <Text style={[type.body, { flex: 1, color: done[i.id] ? t.inkMuted : t.ink }]}>{i.text}</Text>
          </Pressable>
        ))}
      </Section>

      <Field label="Notas" placeholder="Qué pasó y datos del otro conductor." multiline value={notes} onChangeText={setNotes} />

      <Button title="Se complicó, necesito un abogado" variant="danger" onPress={() => router.push('/caso/urgente')} style={{ marginTop: 20 }} />
      <Button title="Guardar y reportar este choque" onPress={report} loading={busy} />
    </Screen>
  );
}
