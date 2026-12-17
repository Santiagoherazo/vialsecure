import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, Text, View } from 'react-native';
import { Callout, ListItem, Notice, SearchField } from '../../components/ui';
import { buscar, META, secciones } from '../../lib/codigo';
import { space, type, useTheme } from '../../lib/theme';

// Lector del Código de Tránsito (funciona sin conexión). Se abre desde el Asistente.
export default function Codigo() {
  const t = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const fechaCodigo = META.actualizado?.split('-').reverse().join('/') ?? null;
  const results = useMemo(() => buscar(query), [query]);
  const sections = useMemo(() => secciones(), []);
  const searching = query.trim().length > 0;

  const header = (
    <View style={{ padding: space.xl, paddingBottom: space.md }}>
      <Callout muted style={{ marginBottom: space.lg }}>{META.ley}. Funciona sin conexión.</Callout>
      <SearchField value={query} onChangeText={setQuery} placeholder="Busca palabra o artículo" />
      {META.sample && <Notice tone="warn">Contenido de prueba. Carga el texto oficial con el importador (ver README).</Notice>}
      {META.historico && (
        <Notice tone="warn">Texto histórico consolidado al {fechaCodigo}. No incluye la Ley 1383 de 2010 ni reformas posteriores; no es la norma vigente.</Notice>
      )}
      {searching && results.length === 0 && (
        <Callout muted style={{ marginTop: space.lg }}>No encontramos artículos con “{query.trim()}”.</Callout>
      )}
    </View>
  );

  const row = (a: { numero: string; titulo: string | null }, last: boolean) => (
    <View style={{ marginHorizontal: space.xl, backgroundColor: t.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: t.line }}>
      <ListItem title={`Artículo ${a.numero}`} subtitle={a.titulo ?? undefined} last={last}
        onPress={() => router.push(`/codigo/${encodeURIComponent(a.numero)}`)} />
    </View>
  );

  return (
    <SectionList style={{ flex: 1, backgroundColor: t.bg }} ListHeaderComponent={header}
      sections={searching ? [{ title: 'Resultados', data: results }] : sections}
      keyExtractor={(a) => a.numero} stickySectionHeadersEnabled={false} keyboardShouldPersistTaps="handled"
      renderSectionHeader={({ section }) => searching ? null : (
        <Text style={[type.label, { color: t.inkMuted, marginHorizontal: space.xl, marginTop: space.xl, marginBottom: space.sm }]}>
          {section.title}
        </Text>
      )}
      renderItem={({ item, index, section }) => row(item, index === section.data.length - 1)}
      contentContainerStyle={{ paddingBottom: space.xxxl }} />
  );
}
