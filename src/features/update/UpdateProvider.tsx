import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Alert, Modal, View } from 'react-native';
import { Body, Button, Callout, Caption, Card, Icon, Notice, ProgressBar, Title } from '../../components/ui';
import { useSession } from '../../lib/session';
import { space, useTheme } from '../../lib/theme';
import {
  currentBuildLabel, currentVersionName, downloadAndOpenInstaller, findAvailableUpdate, isAndroid, type ApkRelease,
} from './apkUpdate';
import { formatBytes } from './version';

interface UpdateContextValue {
  checking: boolean;
  checkForUpdate: (manual?: boolean) => Promise<boolean>;
  currentVersionName: string;
  currentBuild: string;
}

const Ctx = createContext<UpdateContextValue>({
  checking: false, checkForUpdate: async () => false, currentVersionName: '', currentBuild: '',
});

export const useUpdate = () => useContext(Ctx);

export function UpdateProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const t = useTheme();
  const [release, setRelease] = useState<ApkRelease | null>(null);
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoChecked = useRef(false);

  const checkForUpdate = useCallback(async (manual = false): Promise<boolean> => {
    if (!isAndroid()) return false;
    setChecking(true);
    try {
      const latest = await findAvailableUpdate();
      if (latest) {
        setRelease(latest);
        setError(null);
        setOpened(false);
        setProgress(null);
        setVisible(true);
        return true;
      }
      if (manual) {
        Alert.alert('Estás al día', `Tienes la versión ${currentVersionName()} (build ${currentBuildLabel()}).`);
      }
    } catch {
      if (manual) {
        Alert.alert('No se pudo buscar la actualización', 'Revisa tu conexión a internet e inténtalo de nuevo.');
      }
    } finally {
      setChecking(false);
    }
    return false;
  }, []);

  // Revisa automáticamente al abrir la app con sesión iniciada (solo APK release).
  useEffect(() => {
    if (!session || autoChecked.current || !isAndroid() || __DEV__) return;
    autoChecked.current = true;
    const timer = setTimeout(() => { void checkForUpdate(false); }, 1500);
    return () => clearTimeout(timer);
  }, [session, checkForUpdate]);

  const install = useCallback(async () => {
    if (!release || busy) return;
    setBusy(true);
    setError(null);
    setOpened(false);
    setProgress(0);
    try {
      await downloadAndOpenInstaller(release, setProgress);
      setOpened(true);
    } catch (e) {
      setError(e instanceof Error
        ? e.message
        : 'No se pudo descargar el APK. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }, [release, busy]);

  const close = useCallback(() => {
    if (!busy) setVisible(false);
  }, [busy]);

  const modal = (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => { if (!release?.mandatory || opened) close(); }}
    >
      <View style={{
        flex: 1, backgroundColor: 'rgba(11,18,32,0.55)', justifyContent: 'center',
        padding: space.xl,
      }}>
        <Card style={{ padding: space.xl, gap: space.md, width: '100%', maxWidth: 460, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{
              width: 46, height: 46, borderRadius: 12, backgroundColor: t.brandSoft,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="cloud-download-outline" size={24} color={t.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Title>Actualización disponible</Title>
              {release ? (
                <Caption muted>Versión {release.version_name} (build {release.version_code})</Caption>
              ) : null}
            </View>
          </View>

          {release ? (
            <>
              <Body>
                {`APK de ${formatBytes(release.size_bytes)}. Verificamos su huella SHA-256 antes de instalar.`}
              </Body>
              {release.notes ? <Callout muted>{release.notes}</Callout> : null}

              {busy ? (
                <View style={{ gap: space.sm }}>
                  <ProgressBar value={progress ?? 0} />
                  <Caption muted>
                    {progress == null
                      ? 'Descargando actualización…'
                      : progress >= 1
                        ? 'Descarga completa. Abriendo instalador…'
                        : `Descargando actualización… ${Math.round(progress * 100)} %`}
                  </Caption>
                </View>
              ) : null}

              {opened ? (
                <Notice tone="info">
                  Se abrió el instalador de Android. Si el sistema no lo muestra, permite instalar apps
                  desconocidas para VialSecure en Ajustes y pulsa «Volver a abrir el instalador».
                </Notice>
              ) : null}

              {error ? <Notice tone="danger">{error}</Notice> : null}

              <View style={{ gap: space.sm, marginTop: space.sm }}>
                {opened ? (
                  <>
                    <Button title="Volver a abrir el instalador" icon="download-outline"
                      onPress={install} loading={busy} />
                    <Button title="Cerrar" variant="secondary" onPress={close} disabled={busy} />
                  </>
                ) : (
                  <>
                    <Button title="Actualizar ahora" icon="download-outline"
                      onPress={install} loading={busy} />
                    {!release.mandatory ? (
                      <Button title="Más tarde" variant="secondary" onPress={close} disabled={busy} />
                    ) : null}
                  </>
                )}
              </View>
            </>
          ) : null}
        </Card>
      </View>
    </Modal>
  );

  return (
    <Ctx.Provider value={{
      checking, checkForUpdate,
      currentVersionName: currentVersionName(),
      currentBuild: currentBuildLabel(),
    }}>
      {children}
      {modal}
    </Ctx.Provider>
  );
}
