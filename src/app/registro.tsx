import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button, Callout, Field, LargeTitle, Screen } from '../components/ui';
import { authErrorMessage } from '../lib/authErrors';
import { supabase } from '../lib/supabase';
import { space } from '../lib/theme';

export default function Registro() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const fullName = name.trim();
    const cleanEmail = email.trim();
    if (fullName.length < 3) {
      Alert.alert('Revisa tu nombre', 'Escribe tu nombre completo.');
      return;
    }
    if (!cleanEmail || password.length < 6) {
      Alert.alert('Revisa tus datos', 'Escribe un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      Alert.alert('Las contraseñas no coinciden', 'Vuelve a escribir la misma contraseña en los dos campos.');
      return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { full_name: fullName } },
    });

    if (error) {
      setBusy(false);
      Alert.alert('No pudimos crear la cuenta', authErrorMessage(error.message));
      return;
    }

    if (!data.session) {
      setBusy(false);
      Alert.alert(
        'Confirma tu correo',
        'Te enviamos un enlace de confirmación. Ábrelo y luego inicia sesión.',
        [{ text: 'Volver a entrar', onPress: () => router.replace('/login') }],
      );
      return;
    }

    // El trigger ya creó el perfil; guardamos el nombre que escribió la persona.
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ full_name: fullName })
      .eq('id', data.session.user.id);
    setBusy(false);

    if (profileError) {
      Alert.alert(
        'Cuenta creada',
        'Tu cuenta quedó creada, pero no pudimos guardar tu nombre. Podrás completarlo más adelante.',
      );
    }
    router.replace('/');
  }

  return (
    <Screen>
      <View style={{ marginBottom: space.xxl }}>
        <LargeTitle>Crea tu cuenta</LargeTitle>
        <Callout muted style={{ marginTop: space.sm }}>
          Tu nombre aparece en la app. El correo y la contraseña son solo para entrar.
        </Callout>
      </View>

      <Field label="Nombre completo" autoCapitalize="words" autoComplete="name"
        value={name} onChangeText={setName} />
      <Field label="Correo" autoCapitalize="none" keyboardType="email-address" autoComplete="email"
        value={email} onChangeText={setEmail} />
      <Field label="Contraseña" secureTextEntry autoComplete="new-password"
        value={password} onChangeText={setPassword} />
      <Field label="Confirmar contraseña" secureTextEntry autoComplete="new-password"
        value={confirm} onChangeText={setConfirm} />

      <View style={{ marginTop: space.xxl, gap: space.sm }}>
        <Button title="Crear cuenta" onPress={submit} loading={busy} />
        <Button title="Ya tengo cuenta" variant="quiet" disabled={busy}
          onPress={() => router.replace('/login')} />
      </View>
    </Screen>
  );
}
