import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
// Registra la tarea de segundo plano al cargar la app (debe ser a nivel de módulo).
import '../features/alerts/background';
import { setupNotifications } from '../features/alerts/notify';
import { warmUpSpeech } from '../features/alerts/speech';
import { UpdateProvider } from '../features/update/UpdateProvider';
import { SessionProvider, useSession } from '../lib/session';
import { font, useTheme } from '../lib/theme';

setupNotifications().catch(() => { /* sin notificaciones en este entorno */ });

// Sin sesión -> login; con sesión -> app.
function Gate() {
  const { session, loading } = useSession();
  const segments = useSegments();
  const router = useRouter();
  const t = useTheme();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === 'login' || segments[0] === 'registro';
    if (!session && !inAuth) router.replace('/login');
    else if (session && inAuth) router.replace('/');
  }, [loading, session, segments, router]);

  if (loading || !fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator color={t.brand} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: t.bg },
      headerTintColor: t.ink,
      headerShadowVisible: false,
      headerTitleStyle: { fontFamily: font.semibold, fontSize: 17 },
    }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
      <Stack.Screen name="codigo/index" options={{ title: 'Código de Tránsito' }} />
      <Stack.Screen name="codigo/[numero]" options={{ title: 'Artículo' }} />
    </Stack>
  );
}

export default function RootLayout() {
  // Calienta el TTS desde que abre la app: el primer aviso no debe llegar tarde.
  useEffect(() => {
    warmUpSpeech(true);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') warmUpSpeech();
    });
    return () => sub.remove();
  }, []);

  return (
    <SessionProvider>
      <UpdateProvider>
        <StatusBar style="auto" />
        <Gate />
      </UpdateProvider>
    </SessionProvider>
  );
}
