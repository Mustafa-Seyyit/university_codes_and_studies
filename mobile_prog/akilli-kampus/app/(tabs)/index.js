import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { statuses } from '../../src/domain/reports.mjs';
import {
  Button, Callout, Card, Icon, Label, Loading, Page, QueryProblem, ReportRow, SectionTitle, StateCard, layout,
} from '../../src/ui/components';
import { usePalette } from '../../src/ui/theme';
import { useReportQuery } from '../../src/ui/useReportQuery';
import { openReport } from '../../src/ui/routes';

export default function Dashboard() {
  const router = useRouter();
  const palette = usePalette();
  const { data, loading, error, reload } = useReportQuery(useCallback(repository => repository.dashboard(), []));
  const showReport = useCallback(id => openReport(router, id), [router]);

  return (
    <Page tab>
      <View style={layout.spread}>
        <View style={layout.horizontal}>
          <View style={[styles.brand, { backgroundColor: palette.hero }]}>
            <Icon name="location-on" color={palette.mint} size={23} />
          </View>
          <Label accessibilityRole="header" variant="section">Akıllı Kampüs</Label>
        </View>
        <View style={[styles.local, { backgroundColor: palette.tint }]}>
          <Icon name="lock-outline" color={palette.tintText} size={15} />
          <Label variant="smallStrong" tone="tintText">Yerel kayıt</Label>
        </View>
      </View>

      <View style={[styles.hero, { backgroundColor: palette.hero }]}>
        <View style={[styles.ring, { borderColor: palette.heroMuted }]} />
        <View style={[styles.ring, styles.innerRing, { borderColor: palette.heroMuted }]} />
        <View style={styles.heroContent}>
          <Label accessibilityRole="header" variant="display" tone="heroText">Kampüste bir sorun mu var?</Label>
          <Label tone="heroMuted">Fotoğrafını çek, konumu ekle ve çözüm sürecini takip et.</Label>
          <Button title="Yeni bildirim" icon="add" variant="mint"
            onPress={() => router.push('/yeni-bildirim')} style={styles.heroButton} />
        </View>
      </View>

      {error && <QueryProblem error={error} reload={reload} />}
      {!data && loading && <Loading />}
      {data && (
        <>
          {data.skipped > 0 && (
            <Callout warning title="Bazı eski veriler geçiş arşivinde"
              detail={data.skipped + ' kayıt veya veri grubu kısmen ya da tamamen okunamadı. Özgün içerik korundu.'} />
          )}
          <View style={layout.spread}>
            <SectionTitle>Bildirim özeti</SectionTitle>
            <Button title="İstatistikler" variant="quiet" compact onPress={() => router.navigate('/istatistik')} />
          </View>
          <Card style={styles.metrics}>
            {[{ id: '', label: 'Toplam', count: data.counts.total }, ...statuses].map(item => (
              <Pressable key={item.label}
                accessibilityRole="button" accessibilityLabel={item.label + ': ' + (item.count ?? data.counts.statuses[item.id] ?? 0)}
                onPress={() => router.navigate({ pathname: '/bildirimler', params: { durum: item.id || 'all' } })}
                style={({ pressed }) => [styles.metric, { opacity: pressed ? 0.68 : 1 }]}>
                <Label variant="headline" tone="accent">{item.count ?? data.counts.statuses[item.id] ?? 0}</Label>
                <Label variant="smallStrong" tone="muted">{item.label}</Label>
              </Pressable>
            ))}
          </Card>
          <View style={layout.spread}>
            <SectionTitle>Son bildirimler</SectionTitle>
            <Button title="Tümünü gör" icon="arrow-forward" variant="quiet" compact
              onPress={() => router.navigate({ pathname: '/bildirimler', params: { durum: 'all' } })} />
          </View>
          {data.recent.length ? (
            <View style={layout.group}>
              {data.recent.map(report => <ReportRow key={report.id} report={report} open={showReport} />)}
            </View>
          ) : <StateCard title="Henüz bildirim yok" detail="İlk kaydınız burada görünecek." />}
        </>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  brand: { width: 37, height: 37, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  local: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 99 },
  hero: { overflow: 'hidden', borderRadius: 24 },
  ring: { position: 'absolute', width: 270, height: 270, right: -140, top: -90, borderRadius: 135, borderWidth: 1, opacity: 0.25 },
  innerRing: { transform: [{ scale: 0.82 }] },
  heroContent: { padding: 23, gap: 12, alignItems: 'flex-start' },
  heroButton: { marginTop: 4 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexGrow: 1, flexBasis: '42%', minHeight: 60, alignItems: 'flex-start', justifyContent: 'center', paddingLeft: 5 },
});
