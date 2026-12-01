import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { categories, statuses } from '../../src/domain/reports.mjs';
import { Card, Label, Loading, Page, PageHeading, QueryProblem, SectionTitle, StateCard, layout } from '../../src/ui/components';
import { usePalette } from '../../src/ui/theme';
import { useReportQuery } from '../../src/ui/useReportQuery';

const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 0 });

function Distribution({ title, options, counts, total }) {
  const palette = usePalette();
  return (
    <Card style={styles.chart}>
      <SectionTitle>{title}</SectionTitle>
      {options.map(item => {
        const count = counts[item.id] ?? 0;
        const ratio = count / total;
        return (
          <View key={item.id} accessible accessibilityLabel={item.label + ', ' + count + ' bildirim, ' + percent.format(ratio)}
            style={styles.barRow}>
            <View style={layout.spread}>
              <Label variant="smallStrong">{item.label}</Label>
              <Label variant="small" tone="muted">{count} · {percent.format(ratio)}</Label>
            </View>
            <View style={[styles.track, { backgroundColor: palette.track }]}>
              <View style={[styles.fill, { width: (ratio * 100) + '%', backgroundColor: item.color }]} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

export default function Statistics() {
  const { data, error, loading, reload } = useReportQuery(useCallback(repository => repository.statistics(), []));
  const rate = data?.total ? (data.statuses.resolved ?? 0) / data.total : 0;
  return (
    <Page tab>
      <PageHeading title="İstatistikler" description="Bu cihazda kayıtlı bildirimlerin dağılımı." />
      {error && <QueryProblem error={error} reload={reload} />}
      {!data && loading && <Loading />}
      {data && (data.total > 0 ? (
        <>
          <Card>
            <Label tone="muted" variant="smallStrong">Çözülme oranı</Label>
            <Label tone="accent" variant="display">{percent.format(rate)}</Label>
            <Label tone="muted">{data.total} bildirimin {data.statuses.resolved ?? 0} tanesi çözüldü.</Label>
          </Card>
          <Distribution title="Duruma göre" options={statuses} counts={data.statuses} total={data.total} />
          <Distribution title="Kategoriye göre" options={categories} counts={data.categories} total={data.total} />
        </>
      ) : <StateCard icon="bar-chart" title="Henüz analiz edilecek bildirim yok" detail="İlk bildirimden sonra grafikler burada görünür." />)}
    </Page>
  );
}
const styles = StyleSheet.create({
  chart: { gap: 14 },
  barRow: { gap: 4 },
  track: { height: 8, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
});
