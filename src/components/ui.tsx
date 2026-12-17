import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentProps, ReactNode, useState } from 'react';
import {
  ActivityIndicator, ColorValue, Pressable, ScrollView, StyleProp, Switch, Text, TextInput, TextInputProps,
  TextStyle, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { elevation, font, MIN_TOUCH, radius, space, type, useTheme } from '../lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: ColorValue }) {
  const t = useTheme();
  return <Ionicons name={name} size={size} color={(color ?? t.ink) as string} />;
}

// ---------- Estructura ----------

export function Screen({
  children, headerless, scroll = true,
}: { children: ReactNode; headerless?: boolean; scroll?: boolean }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const pad = {
    paddingTop: headerless ? insets.top + space.lg : space.lg,
    paddingHorizontal: space.xl,
    paddingBottom: insets.bottom + space.xxxl,
  };
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {scroll
        ? <ScrollView contentContainerStyle={pad} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        : <View style={[{ flex: 1 }, pad]}>{children}</View>}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[{
      backgroundColor: t.card, borderRadius: radius.card, borderWidth: 1, borderColor: t.line,
    }, style]}>{children}</View>
  );
}

// Grupo de filas dentro de una tarjeta, con separadores finos.
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: space.xxl }}>
      {title ? <Label style={{ marginBottom: space.sm, marginLeft: space.xs }}>{title}</Label> : null}
      <Card style={{ overflow: 'hidden' }}>{children}</Card>
    </View>
  );
}

// ---------- Texto ----------

type TextProps = { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean; numberOfLines?: number };
const make = (base: TextStyle) => {
  const NamedText = ({ children, style, muted, numberOfLines }: TextProps) => {
    const t = useTheme();
    return <Text numberOfLines={numberOfLines} style={[base, { color: muted ? t.inkMuted : t.ink }, style]}>{children}</Text>;
  };
  NamedText.displayName = 'NamedText';
  return NamedText;
};
export const LargeTitle = make(type.largeTitle);
export const Title = make(type.title);
export const Headline = make(type.headline);
export const Body = make(type.body);
export const Callout = make(type.callout);
export const Caption = make({ ...type.caption });
export const Label = ({ children, style }: Omit<TextProps, 'muted'>) => {
  const t = useTheme();
  return <Text style={[type.label, { color: t.inkMuted }, style]}>{children}</Text>;
};

// ---------- Filas ----------

export function ListItem({
  title, subtitle, icon, trailing, onPress, last,
}: {
  title: string; subtitle?: string; icon?: IconName; trailing?: ReactNode;
  onPress?: () => void; last?: boolean;
}) {
  const t = useTheme();
  const content = (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60,
      paddingHorizontal: space.lg, paddingVertical: space.md,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: t.line,
    }}>
      {icon ? (
        <View style={{
          width: 36, height: 36, borderRadius: 10, backgroundColor: t.brandSoft,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon name={icon} size={20} color={t.brand} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={[type.headline, { color: t.ink }]}>{title}</Text>
        {subtitle ? <Text style={[type.caption, { color: t.inkMuted, marginTop: 1 }]}>{subtitle}</Text> : null}
      </View>
      {trailing ?? (onPress ? <Icon name="chevron-forward" size={18} color={t.inkMuted} /> : null)}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ backgroundColor: pressed ? t.bg : 'transparent' })}>
      {content}
    </Pressable>
  );
}

export function SwitchItem({
  title, subtitle, value, onChange, icon, last,
}: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void; icon?: IconName; last?: boolean }) {
  const t = useTheme();
  return (
    <ListItem title={title} subtitle={subtitle} icon={icon} last={last}
      trailing={<Switch value={value} onValueChange={onChange}
        trackColor={{ true: t.brand, false: t.line }} thumbColor="#FFFFFF" />} />
  );
}

// ---------- Acciones ----------

export function Button({
  title, onPress, variant = 'primary', icon, disabled, loading, style,
}: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'quiet';
  icon?: IconName; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const look = {
    primary: { bg: t.brand, fg: t.onBrand, border: t.brand },
    danger: { bg: t.danger, fg: '#FFFFFF', border: t.danger },
    secondary: { bg: t.card, fg: t.ink, border: t.line },
    quiet: { bg: 'transparent', fg: t.brand, border: 'transparent' },
  }[variant];
  return (
    <Pressable onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={({ pressed }) => [{
        minHeight: 52, borderRadius: radius.control, flexDirection: 'row', gap: space.sm,
        alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl,
        backgroundColor: look.bg, borderWidth: 1, borderColor: look.border,
        opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
      }, style]}>
      {loading ? <ActivityIndicator color={look.fg} /> : (
        <>
          {icon ? <Icon name={icon} size={20} color={look.fg} /> : null}
          <Text style={[type.headline, { color: look.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

// Botón circular flotante sobre el mapa.
export function FloatingButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [{
        width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: t.card,
        alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.9 : 1,
      }, elevation(t, 2)]}>
      <Icon name={icon} size={22} />
    </Pressable>
  );
}

// ---------- Formularios ----------

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ marginTop: space.lg }}>
      <Text style={[type.label, { color: t.ink, marginBottom: space.sm }]}>{label}</Text>
      <TextInput
        {...props}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
        placeholderTextColor={t.inkMuted}
        style={[{
          backgroundColor: t.card, borderRadius: radius.control, paddingHorizontal: space.lg,
          borderWidth: 1.5, borderColor: focused ? t.brand : t.line, color: t.ink,
          fontFamily: font.regular, fontSize: 16, minHeight: 52,
        }, style]}
      />
    </View>
  );
}

export function SearchField({ value, onChangeText, placeholder }: { value: string; onChangeText: (v: string) => void; placeholder: string }) {
  const t = useTheme();
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: t.card,
      borderRadius: radius.control, borderWidth: 1, borderColor: t.line, paddingHorizontal: space.md, minHeight: 48,
    }}>
      <Icon name="search" size={18} color={t.inkMuted} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={t.inkMuted}
        autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing"
        style={{ flex: 1, color: t.ink, fontFamily: font.regular, fontSize: 16, paddingVertical: space.md }} />
    </View>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: t.bg, borderRadius: radius.control, padding: 3 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={{
              flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center',
              borderRadius: radius.control - 3, backgroundColor: on ? t.card : 'transparent',
            }}>
            <Text style={[type.label, { color: on ? t.ink : t.inkMuted, fontFamily: on ? font.semibold : font.medium }]}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------- Avisos ----------

export function Notice({
  children, tone = 'info', icon,
}: { children: ReactNode; tone?: 'info' | 'warn' | 'danger'; icon?: IconName }) {
  const t = useTheme();
  const look = {
    info: { bg: t.brandSoft, fg: t.brand, text: t.ink, icon: 'information-circle' as IconName },
    warn: { bg: t.warnSoft, fg: t.warn, text: t.onWarnSoft, icon: 'warning' as IconName },
    danger: { bg: t.dangerSoft, fg: t.danger, text: t.onDangerSoft, icon: 'alert-circle' as IconName },
  }[tone];
  return (
    <View style={{
      flexDirection: 'row', gap: space.md, backgroundColor: look.bg, borderRadius: radius.control,
      padding: space.md, marginTop: space.md,
    }}>
      <Icon name={icon ?? look.icon} size={20} color={look.fg} />
      <Text style={[type.callout, { color: look.text, flex: 1 }]}>{children}</Text>
    </View>
  );
}

// ---------- Piezas de interfaz adicionales ----------

type Tone = 'neutral' | 'ok' | 'info' | 'warn' | 'danger';

export function Pill({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = useTheme();
  const look = {
    neutral: { bg: t.bg, fg: t.inkMuted },
    ok: { bg: t.okSoft, fg: t.onOkSoft },
    info: { bg: t.brandSoft, fg: t.brand },
    warn: { bg: t.warnSoft, fg: t.onWarnSoft },
    danger: { bg: t.dangerSoft, fg: t.onDangerSoft },
  }[tone];
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: look.bg,
      borderRadius: 20, paddingHorizontal: space.md, paddingVertical: 5, alignSelf: 'flex-start',
    }}>
      {icon ? <Icon name={icon} size={13} color={look.fg} /> : null}
      <Text style={[type.label, { color: look.fg }]}>{label}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected: boolean; onPress: () => void; icon?: IconName }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      style={[{
        flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: space.lg,
        borderRadius: 18, backgroundColor: selected ? t.brand : t.card, borderWidth: 1,
        borderColor: selected ? t.brand : t.line,
      }, selected ? undefined : elevation(t)]}>
      {icon ? <Icon name={icon} size={15} color={selected ? t.onBrand : t.inkMuted} /> : null}
      <Text style={[type.label, { color: selected ? t.onBrand : t.ink }]}>{label}</Text>
    </Pressable>
  );
}

// Señal de "velocidad máxima": círculo blanco con aro rojo.
export function SpeedLimitSign({ value, size = 44 }: { value: number; size?: number }) {
  return (
    <View accessibilityLabel={`Límite ${value} kilómetros por hora`} style={{
      width: size, height: size, borderRadius: size / 2, borderWidth: size * 0.12, borderColor: '#D62828',
      backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    }}>
      <Text style={{ fontFamily: font.bold, fontSize: size * 0.38, color: '#0B1220', letterSpacing: -0.5 }}>{value}</Text>
    </View>
  );
}

export function IconBadge({ name, color, background, size = 44 }: { name: IconName; color: string; background: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={size * 0.5} color={color} />
    </View>
  );
}

export function StatTile({ label, children }: { label: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, borderRadius: radius.control, padding: space.md, minHeight: 78, justifyContent: 'space-between' }}>
      <Text style={[type.caption, { color: t.inkMuted }]}>{label}</Text>
      <View style={{ minHeight: 34, justifyContent: 'center' }}>{children}</View>
    </View>
  );
}

export function DetailRow({ icon, label, value, locked }: { icon: IconName; label: string; value: string; locked?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: t.line }}>
      <Icon name={locked ? 'lock-closed' : icon} size={18} color={t.inkMuted} />
      <Text style={[type.callout, { color: t.inkMuted, flex: 1 }]}>{label}</Text>
      <Text style={[type.callout, { color: t.ink, fontFamily: font.medium, textAlign: 'right', flexShrink: 1 }]}>{value}</Text>
    </View>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const t = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: t.line, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: color ?? t.brand }} />
    </View>
  );
}

export function Avatar({ text, size = 64 }: { text: string; size?: number }) {
  const t = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.bold, fontSize: size * 0.38, color: t.brand }}>{text.slice(0, 2).toUpperCase()}</Text>
    </View>
  );
}

export function SheetHandle() {
  const t = useTheme();
  return <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: t.line, alignSelf: 'center', marginBottom: space.lg }} />;
}
