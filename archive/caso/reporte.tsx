import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import { Body, Button, Field, Notice, Screen, Section, Small, Title } from '../../components/ui';
import { createCase, quietLocation, uploadEvidence } from '../../lib/cases';
import { useSession } from '../../lib/session';
import { radius } from '../../lib/theme';
import { CaseType } from '../../lib/types';

const COPY: Record<string, { title: string; help: string; label: string; placeholder: string; photo: string }> = {
  fotomulta: {
    title: 'Recibí una fotomulta',
    help: 'Sube el comparendo y cuéntanos dónde y cuándo ocurrió. Un abogado revisa si el proceso tuvo fallas.',
    label: 'Qué pasó',
    placeholder: 'Fecha, lugar, qué dice el comparendo y si viste señalización.',
    photo: 'Foto del comparendo',
  },
  inmovilizacion: {
    title: 'Me inmovilizaron el carro',
    help: 'Documenta lo que está pasando: quién actuó, qué motivo dieron y qué papeles te entregaron.',
    label: 'Qué pasó',
    placeholder: 'Quién intervino y qué motivo te dieron.',
    photo: 'Foto del procedimiento o de los documentos',
  },
  seguro_en_escena: {
    title: 'El seguro llegó a la escena',
    help: 'Cuéntanos qué te piden o te hacen firmar. No firmes nada que no entiendas.',
    label: 'Qué te piden',
    placeholder: 'Qué te pidió el perito o la aseguradora.',
    photo: 'Foto de los documentos que te presentan',
  },
};

export default function Reporte() {
  const router = useRouter();
  const { session } = useSession();
  const { tipo } = useLocalSearchParams<{ tipo?: string }>();
  const kind = (tipo && tipo in COPY ? tipo : 'fotomulta') as CaseType;
  const copy = COPY[kind];

  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function addPhoto(fromCamera: boolean) {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Necesitamos tu permiso', 'Actívalo en los ajustes del teléfono para adjuntar fotos.');
      return;
    }
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled && result.assets[0]) setPhotos((p) => [...p, result.assets[0].uri].slice(0, 6));
  }

  async function submit() {
    if (!session) return;
    if (description.trim().length < 10) {
      Alert.alert('Cuéntanos un poco más', 'Escribe al menos una frase para que el abogado entienda tu caso.');
      return;
    }
    setBusy(true);
    try {
      const evidencePaths = await Promise.all(photos.map((uri) => uploadEvidence(uri, session.user.id)));
      const loc = await quietLocation();
      const res = await createCase({ caseType: kind, description: description.trim(), evidencePaths, ...loc });
      router.replace(`/caso/${res.id}`);
    } catch {
      Alert.alert('No pudimos enviar tu caso', 'Revisa tu conexión e inténtalo de nuevo. Lo que escribiste sigue aquí.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Title>{copy.title}</Title>
      <Body muted style={{ marginTop: 4 }}>{copy.help}</Body>

      <Field label={copy.label} placeholder={copy.placeholder} multiline value={description} onChangeText={setDescription} />

      <Section title={copy.photo}>
        {photos.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
            {photos.map((uri) => (
              <Pressable key={uri} accessibilityRole="button" accessibilityLabel="Quitar foto"
                onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}>
                <Image source={{ uri }} style={{ width: 84, height: 84, borderRadius: radius.panel }} />
              </Pressable>
            ))}
          </View>
        )}
        {photos.length > 0 && <Small>Toca una foto para quitarla.</Small>}
        <Button title="Tomar foto" variant="secondary" onPress={() => addPhoto(true)} />
        <Button title="Elegir de la galería" variant="secondary" onPress={() => addPhoto(false)} />
      </Section>

      <Notice>Esto es orientación, no asesoría legal definitiva. Un abogado revisa tu caso antes de cualquier trámite.</Notice>
      <Button title="Enviar caso" onPress={submit} loading={busy} style={{ marginTop: 20 }} />
    </Screen>
  );
}
