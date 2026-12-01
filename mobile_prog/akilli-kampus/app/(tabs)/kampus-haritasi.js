import { useCallback, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { categories, categoryFor, regionFor } from '../../src/domain/reports.mjs';
import {
  Button, Card, Chip, ChipGroup, Label, Loading, Page, PageHeading, QueryProblem, StateCard,
  StatusPill, layout,
} from '../../src/ui/components';
import { MapFrame } from '../../src/ui/maps';
import { openReport } from '../../src/ui/routes';
import { useReportQuery } from '../../src/ui/useReportQuery';

const options = [{ id: 'all', label: 'Tümü' }, ...categories];
const keyExtractor = item => item.id;

export default function CampusMap() {
  const router = useRouter();
  const [category, setCategory] = useState('all');
  const [selection, setSelection] = useState(null);
  const map = useRef(null);
  const { data, loading, error, reload } = useReportQuery(useCallback(repository => repository.mapPoints(category), [category]));
  const region = useMemo(() => regionFor(data?.map(item => item.coordinates) ?? []), [data]);
  const selected = data?.find(item => item.id === selection);

  const selectPoint = useCallback(item => {
    setSelection(item.id);
    const camera = regionFor([item.coordinates]);
    if (camera) map.current?.animateToRegion(camera, 300);
  }, []);
  const renderPoint = useCallback(({ item }) => (
    <Chip title={item.title.length > 42 ? item.title.slice(0, 41) + '…' : item.title}
      icon={categoryFor(item.category).icon} onPress={() => selectPoint(item)} active={selection === item.id} />
  ), [selection, selectPoint]);

  return (
    <Page tab scroll={false}>
      <View style={[layout.content, styles.body]}>
        <PageHeading title="Kampüs haritası" />
        <ChipGroup options={options} value={category} onChange={value => { setCategory(value); setSelection(null); }}
          horizontal label="Harita kategori filtresi" />
        {error && <QueryProblem error={error} reload={reload} />}
        {!region && loading && <Loading />}
        {!region && !loading && !error && (
          <StateCard icon="location-off" title="Gösterilecek konum yok"
            detail={category === 'all' ? 'Konumu olan bildirimler burada görünür.' : 'Bu kategoride konumlu bildirim bulunamadı.'}
            action={category !== 'all' && <Button title="Tüm kategoriler" variant="secondary" onPress={() => setCategory('all')} />} />
        )}
        {region && (
          <>
            <View style={layout.spread}>
              <Label variant="small" tone="muted" accessibilityLiveRegion="polite">{data.length} konum</Label>
              <Button title="Tümünü göster" icon="my-location" variant="quiet" compact
                onPress={() => { setSelection(null); map.current?.animateToRegion(region, 300); }} />
            </View>
            <MapFrame key={category} ref={map} initialRegion={region} accessibilityLabel="Kampüs bildirimleri haritası"
              style={styles.map}>
              {data.map(item => (
                <Marker key={item.id} coordinate={item.coordinates} pinColor={categoryFor(item.category).color}
                  title={item.title} onPress={() => setSelection(item.id)} />
              ))}
            </MapFrame>
            <View>
              <FlatList horizontal data={data} renderItem={renderPoint} keyExtractor={keyExtractor}
                accessibilityLabel="Haritadaki bildirimler" style={styles.pointList} contentContainerStyle={styles.points}
                showsHorizontalScrollIndicator={false} />
            </View>
            {selected && (
              <Card style={styles.selection}>
                <View style={styles.selectedText}>
                  <Label variant="rowTitle" numberOfLines={2}>{selected.title}</Label>
                  <StatusPill status={selected.status} />
                </View>
                <Button title="Detayı aç" icon="arrow-forward" variant="secondary" compact onPress={() => openReport(router, selected.id)} />
              </Card>
            )}
          </>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingTop: 16, paddingBottom: 14, gap: 10 },
  map: { flex: 1, minHeight: 100 },
  pointList: { flexGrow: 0 },
  points: { gap: 7 },
  selection: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  selectedText: { flexGrow: 1, flexShrink: 1, gap: 4 },
});
