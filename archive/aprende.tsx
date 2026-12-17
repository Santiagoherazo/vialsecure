import { useEffect, useState } from 'react';
import { Body, Notice, Row, Screen, Section, Title } from '../../components/ui';
import { useSession } from '../../lib/session';
import { supabase } from '../../lib/supabase';
import { DriverType } from '../../lib/types';

interface Article { id: string; title: string; body: string; driver_types: DriverType[]; }

export default function Aprende() {
  const { profile } = useSession();
  const [articles, setArticles] = useState<Article[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    supabase
      .from('education_content')
      .select('id, title, body, driver_types')
      .order('published_at', { ascending: false })
      .then(({ data }) => { setArticles((data as Article[]) ?? []); setLoaded(true); });
  }, []);

  // driver_types vacío = aplica a todos
  const visible = articles.filter(
    (a) => a.driver_types.length === 0 || (profile?.driver_type && a.driver_types.includes(profile.driver_type)),
  );

  return (
    <Screen headerless>
      <Title>Tus derechos al volante</Title>
      <Section>
        {loaded && visible.length === 0 && (
          <Notice>Estamos preparando lecturas cortas, revisadas por abogados. Vuelve pronto.</Notice>
        )}
        {visible.map((a) => (
          <Row key={a.id} title={a.title} onPress={() => setOpen(open === a.id ? null : a.id)}
            trailing={<Body muted>{open === a.id ? '−' : '+'}</Body>}>
            {open === a.id && <Body muted style={{ paddingBottom: 16 }}>{a.body}</Body>}
          </Row>
        ))}
      </Section>
    </Screen>
  );
}
