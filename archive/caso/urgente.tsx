import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking } from 'react-native';
import { Body, Button, Field, Notice, Screen, Section, Title } from '../../components/ui';
import { createCase, quietLocation } from '../../lib/cases';

// Lo PRIMERO que ve el usuario es el aviso de emergencias reales: la app
// conecta con asesoría legal, no reemplaza a policía ni ambulancia.
export default function Urgente() {
  const router = useRouter();
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  function confirm() {
    // Una confirmación corta evita activaciones por error sin frenar una urgencia real.
    Alert.alert('¿Pedir un abogado ahora?', 'Avisamos a un abogado de turno para que te contacte.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Pedir abogado', style: 'destructive', onPress: send },
    ]);
  }

  async function send() {
    setBusy(true);
    try {
      const loc = await quietLocation();
      const res = await createCase({
        caseType: 'choque',
        description: description.trim() || 'Ayuda urgente solicitada por el usuario.',
        forceUrgent: true,
        ...loc,
      });
      router.replace(`/caso/${res.id}`);
    } catch {
      Alert.alert('No pudimos enviar tu solicitud', 'Inténtalo de nuevo. Si es una emergencia, llama al 123.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Notice tone="danger" title="¿Hay heridos o peligro real?"
        action={<Button title="Llamar al 123" variant="danger" onPress={() => Linking.openURL('tel:123')} />}>
        Llama primero a emergencias. Esta app no las reemplaza.
      </Notice>

      <Section>
        <Title>Pedir un abogado</Title>
        <Body muted style={{ marginTop: 4 }}>Un abogado de turno te contacta lo antes posible.</Body>
        <Field label="Qué está pasando (opcional)" placeholder="Una frase basta." multiline
          value={description} onChangeText={setDescription} />
        <Button title="Pedir abogado ahora" onPress={confirm} loading={busy} style={{ marginTop: 20 }} />
      </Section>
    </Screen>
  );
}
