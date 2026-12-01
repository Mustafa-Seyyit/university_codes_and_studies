import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { categoryFor, formatDate, priorityFor, statusFor } from '../domain/reports.mjs';
import { photoUri } from '../native/device';
import { space, usePalette } from './theme';

export function Icon({ name, color, size = 21 }) {
  return <MaterialIcons accessible={false} name={name} size={size} color={color} />;
}

export function Label({ children, variant = 'body', tone = 'ink', style, ...props }) {
  const palette = usePalette();
  return <Text {...props} style={[styles[variant], { color: palette[tone] }, style]}>{children}</Text>;
}

export function Button({ title, icon, variant = 'primary', disabled, busy, onPress, style, compact = false, testID }) {
  const palette = usePalette();
  const colors = {
    primary: [palette.accent, palette.accentText, palette.accent],
    mint: [palette.mint, palette.onMint, palette.mint],
    secondary: [palette.surface, palette.ink, palette.border],
    danger: [palette.dangerBg, palette.danger, palette.dangerBg],
    quiet: ['transparent', palette.accent, 'transparent'],
  };
  const [backgroundColor, color, borderColor] = colors[variant];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || busy), busy: Boolean(busy) }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, compact && styles.compactButton,
        { backgroundColor, borderColor, opacity: disabled ? 0.5 : pressed ? 0.78 : 1 }, style,
      ]}
    >
      {busy ? <ActivityIndicator color={color} /> : icon && <Icon name={icon} color={color} />}
      <Text style={[styles.buttonLabel, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ title, icon, active = false, disabled, onPress }) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, {
        backgroundColor: active ? palette.tint : palette.surface,
        borderColor: active ? palette.accent : palette.border,
        opacity: disabled ? 0.55 : pressed ? 0.72 : 1,
      }]}
    >
      {icon && <Icon name={icon} size={17} color={active ? palette.tintText : palette.muted} />}
      <Label variant="smallStrong" tone={active ? 'tintText' : 'ink'}>{title}</Label>
    </Pressable>
  );
}

export function ChipGroup({ options, value, onChange, horizontal = false, label, disabled = false }) {
  const chips = options.map(item => <Chip key={item.id} title={item.label} icon={item.icon}
    active={value === item.id} disabled={disabled} onPress={() => onChange(item.id)} />);
  return horizontal ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={label}
      contentContainerStyle={styles.chipStrip} keyboardShouldPersistTaps="handled">
      {chips}
    </ScrollView>
  ) : <View style={styles.chipWrap}>{chips}</View>;
}

export function Page({ children, tab = false, scroll = true, style, ...props }) {
  const palette = usePalette();
  return (
    <SafeAreaView edges={tab ? ['top', 'left', 'right'] : ['bottom', 'left', 'right']}
      style={[styles.page, { backgroundColor: palette.background }, style]}>
      {scroll ? <ScrollView {...props} keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}>{children}</ScrollView> : children}
    </SafeAreaView>
  );
}

export function PageHeading({ title, description, action }) {
  return (
    <View style={styles.heading}>
      <View style={styles.headingText}>
        <Label accessibilityRole="header" variant="display">{title}</Label>
        {description && <Label tone="muted">{description}</Label>}
      </View>
      {action}
    </View>
  );
}

export function Card({ children, style }) {
  const palette = usePalette();
  return <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }, style]}>{children}</View>;
}

export function SectionTitle({ children }) {
  return <Label accessibilityRole="header" variant="section">{children}</Label>;
}

export function Callout({ title, detail, icon = 'info-outline', warning = false, action }) {
  const palette = usePalette();
  const color = warning ? 'danger' : 'tintText';
  return (
    <View style={[styles.callout, { backgroundColor: warning ? palette.dangerBg : palette.tint }]}>
      <Icon name={icon} color={palette[color]} />
      <View style={styles.calloutText}>
        <Label variant="smallStrong" tone={color} accessibilityLiveRegion={warning ? 'polite' : 'none'}>{title}</Label>
        {detail && <Label variant="small" tone={color}>{detail}</Label>}
        {action}
      </View>
    </View>
  );
}

export function StateCard({ icon = 'inbox', title, detail, action }) {
  const palette = usePalette();
  return (
    <Card style={styles.stateCard}>
      <View style={[styles.stateIcon, { backgroundColor: palette.tint }]}>
        <Icon name={icon} color={palette.tintText} size={27} />
      </View>
      <Label accessibilityRole="header" variant="section" style={styles.center}>{title}</Label>
      {detail && <Label tone="muted" style={styles.center}>{detail}</Label>}
      {action}
    </Card>
  );
}

export function Loading() {
  const palette = usePalette();
  return <ActivityIndicator accessibilityLabel="Yükleniyor" style={styles.loading} size="large" color={palette.accent} />;
}

export function QueryProblem({ error, reload }) {
  return <StateCard icon="error-outline" title={error}
    action={<Button title="Tekrar dene" icon="refresh" variant="secondary" onPress={reload} />} />;
}

export function Field({ label, error, help, multiline, style, ...props }) {
  const palette = usePalette();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Label variant="smallStrong">{label}</Label>
      <TextInput
        accessibilityLabel={label}
        selectionColor={palette.accent}
        placeholderTextColor={palette.muted}
        multiline={multiline}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.input, multiline && styles.multiline, {
            color: palette.ink, backgroundColor: palette.raised,
            borderColor: error ? palette.danger : focused ? palette.accent : palette.border,
          }, style,
        ]}
        {...props}
      />
      {error ? <FieldError>{error}</FieldError> : help && <Label variant="small" tone="muted">{help}</Label>}
    </View>
  );
}

export function FieldError({ children }) {
  return children ? <Label variant="smallStrong" tone="danger" accessibilityLiveRegion="polite">{children}</Label> : null;
}

export function ReportPhoto({ path, uri, style, label = 'Bildirim fotoğrafı', placeholder = false }) {
  const palette = usePalette();
  const source = uri ?? photoUri(path);
  const [failedSource, setFailedSource] = useState(null);
  return (
    <View style={[styles.photo, { backgroundColor: palette.track }, style]}
      accessible={Boolean(label && !placeholder && (!source || source === failedSource))}
      accessibilityLabel={!placeholder && label && (!source || source === failedSource) ? label + ' gösterilemiyor' : undefined}>
      {source && source !== failedSource ? (
        <Image source={source} style={StyleSheet.absoluteFill} recyclingKey={source} contentFit="cover" cachePolicy="none"
          accessibilityLabel={label} accessible={Boolean(label)} onError={() => setFailedSource(source)} />
      ) : (
        <Icon name={placeholder ? 'add-a-photo' : 'hide-image'} color={palette.muted} size={26} />
      )}
    </View>
  );
}

export function StatusPill({ status }) {
  const palette = usePalette();
  const meta = statusFor(status);
  const tone = meta.id === 'pending' ? 'amber' : meta.id === 'in_progress' ? 'blue' : 'tintText';
  return (
    <View style={[styles.badge, { backgroundColor: meta.id === 'resolved' ? palette.tint : palette.track }]}>
      <View style={[styles.dot, { backgroundColor: palette[tone] }]} />
      <Label variant="micro" tone={tone}>{meta.label}</Label>
    </View>
  );
}

export const ReportRow = memo(function ReportRow({ report, open }) {
  const palette = usePalette();
  const category = categoryFor(report.category);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[report.title, category.label, statusFor(report.status).label].join(', ')}
      onPress={() => open(report.id)}
      style={({ pressed }) => [styles.reportRow, {
        backgroundColor: palette.surface, borderColor: palette.border, opacity: pressed ? 0.72 : 1,
      }]}>
      <ReportPhoto path={report.cover} style={styles.thumbnail} label="" />
      <View style={styles.rowText}>
        <Label variant="smallStrong" tone="accent">{category.label}</Label>
        <Label variant="rowTitle" numberOfLines={2}>{report.title}</Label>
        <View style={styles.metaRow}>
          <StatusPill status={report.status} />
          {report.priority === 3 && <Label variant="smallStrong" tone="danger">{priorityFor(3).label} öncelik</Label>}
        </View>
        <Label variant="small" tone="muted">{formatDate(report.createdAt)}</Label>
      </View>
      <Icon name="chevron-right" color={palette.muted} />
    </Pressable>
  );
});

export const layout = StyleSheet.create({
  horizontal: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  group: { gap: 10 },
  content: { width: '100%', maxWidth: space.maxWidth, alignSelf: 'center', paddingHorizontal: space.gutter },
});

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { width: '100%', maxWidth: space.maxWidth, alignSelf: 'center', paddingHorizontal: space.gutter, paddingTop: 16, paddingBottom: 30, gap: 16 },
  display: { fontSize: 33, fontWeight: '800', letterSpacing: -0.8 },
  headline: { fontSize: 27, fontWeight: '800', letterSpacing: -0.55 },
  section: { fontSize: 19, fontWeight: '800', letterSpacing: -0.25 },
  rowTitle: { fontSize: 17, fontWeight: '700', letterSpacing: -0.25 },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 19 },
  smallStrong: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  micro: { fontSize: 11, fontWeight: '700' },
  button: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingHorizontal: 15,
    paddingVertical: 12, borderRadius: 13, minHeight: 50, borderWidth: 1 },
  compactButton: { minHeight: 44, paddingHorizontal: 10, paddingVertical: 8 },
  buttonLabel: { fontSize: 15, fontWeight: '800', flexShrink: 1, textAlign: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 100,
    paddingHorizontal: 12, paddingVertical: 9, minHeight: 44 },
  chipStrip: { alignItems: 'center', gap: 7, paddingRight: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  headingText: { flexGrow: 1, flexShrink: 1, gap: 2 },
  card: { borderWidth: 1, borderRadius: 19, padding: 15, gap: 12 },
  stateCard: { alignItems: 'center', paddingVertical: 26 },
  stateIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  callout: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 12, padding: 12, gap: 9 },
  calloutText: { flex: 1, gap: 3 },
  loading: { paddingVertical: 26 },
  field: { gap: 5 },
  input: { fontSize: 16, minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
  photo: { overflow: 'hidden', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  badge: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 5, borderRadius: 99,
    paddingHorizontal: 8, paddingVertical: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  reportRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 17, padding: 10, gap: 10 },
  thumbnail: { width: 68, aspectRatio: 1 },
  rowText: { flex: 1, gap: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
});
