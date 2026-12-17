import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';
import { Body, Button, Caption, Label, Notice, Screen, Title } from '../../components/ui';
import { findArticulo, META } from '../../lib/codigo';
import { space } from '../../lib/theme';

export default function ArticuloScreen() {
  const { numero } = useLocalSearchParams<{ numero: string }>();
  const router = useRouter();
  const articulo = findArticulo(decodeURIComponent(numero ?? ''));
  const fechaCodigo = META.actualizado?.split('-').reverse().join('/') ?? null;

  if (!articulo) {
    return <Screen><Body muted>No encontramos ese artículo.</Body></Screen>;
  }

  return (
    <Screen>
      {articulo.capitulo ? <Label>{articulo.capitulo}</Label> : null}
      <Title style={{ marginTop: space.xs }}>Artículo {articulo.numero}</Title>
      {articulo.titulo ? <Body muted style={{ marginTop: space.xs }}>{articulo.titulo}</Body> : null}

      {META.historico && (
        <Notice tone="warn">Texto histórico consolidado al {fechaCodigo}. No incluye la Ley 1383 de 2010 ni reformas posteriores; no es la norma vigente.</Notice>
      )}

      <View style={{ marginTop: space.xl, gap: space.lg }}>
        {articulo.texto.split(/\n{2,}/).map((p, i) => <Body key={i}>{p}</Body>)}
      </View>

      <Button title="Explícamelo con un ejemplo" variant="secondary" icon="chatbubble-ellipses" style={{ marginTop: space.xl }}
        onPress={() => router.push({ pathname: '/asistente', params: { q: `Explícame el artículo ${articulo.numero} con un ejemplo sencillo.` } })} />

      {META.sample && <Notice tone="warn">Texto de prueba, no corresponde a ninguna norma.</Notice>}
      <Caption muted style={{ marginTop: space.xxl }}>
        Fuente: {META.ley}{META.actualizado ? `, consolidada al ${fechaCodigo}` : ''}. Es una consulta informativa:
        verifica siempre la norma vigente en su fuente oficial.
      </Caption>
    </Screen>
  );
}
