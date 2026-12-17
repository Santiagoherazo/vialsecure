import { useState } from 'react';
import { Alert } from 'react-native';
import { Body, Button, Choice, Display, Screen, Small } from '../components/ui';
import { useSession } from '../lib/session';
import { supabase } from '../lib/supabase';
import { DriverType, InsuranceCoverage } from '../lib/types';

const DRIVER_OPTIONS: { value: DriverType; label: string; hint: string }[] = [
  { value: 'particular', label: 'Particular', hint: 'Manejas tu propio vehículo.' },
  { value: 'plataforma', label: 'Conductor de plataforma', hint: 'Uber, Didi, inDrive y similares.' },
  { value: 'taxista', label: 'Taxista', hint: 'Servicio público de pasajeros.' },
];

const INSURANCE_OPTIONS: { value: InsuranceCoverage; label: string; hint: string; taxiOnly?: boolean }[] = [
  { value: 'solo_soat', label: 'Solo SOAT', hint: 'El seguro obligatorio, sin póliza adicional.' },
  { value: 'soat_voluntaria', label: 'SOAT y póliza voluntaria', hint: 'Tienes un seguro de autos además del SOAT.' },
  { value: 'obligatorio_pasajeros', label: 'Seguros obligatorios de pasajeros', hint: 'Los que exige el servicio público.', taxiOnly: true },
];

export default function Onboarding() {
  const { session, refreshProfile } = useSession();
  const [step, setStep] = useState<1 | 2>(1);
  const [driver, setDriver] = useState<DriverType | null>(null);
  const [insurance, setInsurance] = useState<InsuranceCoverage | null>(null);
  const [saving, setSaving] = useState(false);

  async function finish() {
    if (!driver || !insurance || !session) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ driver_type: driver, insurance_coverage: insurance })
      .eq('id', session.user.id);
    setSaving(false);
    if (error) { Alert.alert('No pudimos guardar tu perfil', 'Revisa tu conexión e inténtalo de nuevo.'); return; }
    await refreshProfile(); // el Gate te lleva a la app
  }

  return (
    <Screen headerless>
      <Small>Paso {step} de 2</Small>
      {step === 1 ? (
        <>
          <Display style={{ marginTop: 4 }}>¿Qué tipo de conductor eres?</Display>
          <Body muted style={{ marginTop: 6 }}>Así te mostramos solo lo que aplica a tu caso.</Body>
          {DRIVER_OPTIONS.map((o) => (
            <Choice key={o.value} label={o.label} hint={o.hint} selected={driver === o.value}
              onPress={() => { setDriver(o.value); setInsurance(null); }} />
          ))}
          <Button title="Continuar" onPress={() => setStep(2)} disabled={!driver} style={{ marginTop: 24 }} />
        </>
      ) : (
        <>
          <Display style={{ marginTop: 4 }}>¿Qué seguros tienes?</Display>
          <Body muted style={{ marginTop: 6 }}>Cambia lo que te recomendamos si hay un siniestro.</Body>
          {INSURANCE_OPTIONS.filter((o) => !o.taxiOnly || driver === 'taxista').map((o) => (
            <Choice key={o.value} label={o.label} hint={o.hint} selected={insurance === o.value}
              onPress={() => setInsurance(o.value)} />
          ))}
          <Button title="Empezar" onPress={finish} disabled={!insurance} loading={saving} style={{ marginTop: 24 }} />
          <Button title="Volver" variant="quiet" onPress={() => setStep(1)} disabled={saving} />
        </>
      )}
    </Screen>
  );
}
