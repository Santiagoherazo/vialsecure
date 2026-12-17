import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button, Callout, Field, Icon, LargeTitle, Screen } from '../components/ui';
import { supabase } from '../lib/supabase';
import { space, useTheme } from '../lib/theme';

export default function Login() {
  const t = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(mode: 'in' | 'up') {
    if (!email.trim() || password.length < 6) {
      Alert.alert('Revisa tus datos', 'Escribe un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }
    setBusy(true);
    const creds = { email: email.trim(), password };
    const { error, data } = mode === 'in'
      ? await supabase.auth.signInWithPassword(creds)
      : await supabase.auth.signUp(creds);
    setBusy(false);
    if (error) Alert.alert('No pudimos continuar', error.message);
    else if (mode === 'up' && !data.session) {
      Alert.alert('Confirma tu correo', 'Te enviamos un enlace. Ábrelo y vuelve a entrar.');
    }
  }

  return (
    <Screen headerless>
      <View style={{ marginTop: space.xxxl, marginBottom: space.xxl }}>
        <View style={{
          width: 52, height: 52, borderRadius: 14, backgroundColor: t.brand,
          alignItems: 'center', justifyContent: 'center', marginBottom: space.xl,
        }}>
          <Icon name="videocam" size={26} color={t.onBrand} />
        </View>
        <LargeTitle>Conduce informado</LargeTitle>
        <Callout muted style={{ marginTop: space.sm }}>
          Avisos antes de cada punto de fotodetección y el Código de Tránsito siempre a la mano.
        </Callout>
      </View>

      <Field label="Correo" autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        value={email} onChangeText={setEmail} />
      <Field label="Contraseña" secureTextEntry autoComplete="password" value={password} onChangeText={setPassword} />

      <View style={{ marginTop: space.xxl, gap: space.sm }}>
        <Button title="Entrar" onPress={() => submit('in')} loading={busy} />
        <Button title="Crear una cuenta" variant="quiet" onPress={() => submit('up')} disabled={busy} />
      </View>
    </Screen>
  );
}
