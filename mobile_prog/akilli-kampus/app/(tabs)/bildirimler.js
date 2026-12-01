import { useCallback, useDeferredValue, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { categories, statuses } from '../../src/domain/reports.mjs';
import { getRepository } from '../../src/native/reports';
import {
  Button, Callout, ChipGroup, Field, Label, Loading, Page, PageHeading, QueryProblem, ReportRow, StateCard,
  layout,
} from '../../src/ui/components';
import { openReport } from '../../src/ui/routes';
import { useReportQuery } from '../../src/ui/useReportQuery';

const all = { id: 'all', label: 'Tümü' };
const categoryOptions = [all, ...categories];
const statusOptions = [all, ...statuses];
const sortOptions = [
  { id: 'newest', label: 'En yeni' },
  { id: 'oldest', label: 'En eski' },
  { id: 'priority', label: 'Öncelik' },
];
const keyExtractor = item => item.id;

export default function Reports() {
  const router = useRouter();
  const { durum } = useLocalSearchParams();
  const status = statuses.some(item => item.id === durum) ? durum : 'all';
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const deferredSearch = useDeferredValue(search);
  const filters = { search: deferredSearch, status, category, sort };
  const load = useCallback(repository => repository.list({
    search: deferredSearch, status, category, sort,
  }), [deferredSearch, status, category, sort]);
  const { data, error, loading, reload } = useReportQuery(load);
  const [extra, setExtra] = useState(null);
  const request = useRef(null);
  const pages = extra?.base === data ? extra : null;
  const next = pages ? pages.next : data?.next;
  const reports = pages ? pages.reports : data?.reports ?? [];
  const showReport = useCallback(id => openReport(router, id), [router]);
  const renderReport = useCallback(({ item }) => <ReportRow report={item} open={showReport} />, [showReport]);
  const hasFilters = Boolean(search || status !== 'all' || category !== 'all');

  function resetFilters() {
    setCategory('all');
    setSearch('');
    router.setParams({ durum: 'all' });
  }

  async function loadMore() {
    if (!data || !next || loading || request.current?.base === data) return;
    const current = { base: data };
    request.current = current;
    setExtra({ base: data, reports, next, loading: true });
    try {
      const repository = await getRepository();
      const page = await repository.list(filters, next);
      if (request.current === current) {
        const ids = new Set(reports.map(item => item.id));
        setExtra({
          base: data, reports: [...reports, ...page.reports.filter(item => !ids.has(item.id))], next: page.next,
        });
      }
    } catch {
      if (request.current === current) setExtra({ base: data, reports, next, error: true });
    } finally {
      if (request.current === current) request.current = null;
    }
  }

  const header = (
    <View style={styles.header}>
      <PageHeading title="Bildirimlerim"
        action={<Button title="Yeni" icon="add" compact onPress={() => router.push('/yeni-bildirim')} />} />
      <Field label="Bildirim ara" placeholder="Başlık, açıklama veya adres" value={search}
        onChangeText={setSearch} maxLength={120} returnKeyType="search" />
      <View style={styles.filter}>
        <Label variant="smallStrong" tone="muted">Kategori</Label>
        <ChipGroup options={categoryOptions} value={category} onChange={setCategory} horizontal label="Kategori filtresi" />
      </View>
      <View style={styles.filter}>
        <Label variant="smallStrong" tone="muted">Durum</Label>
        <ChipGroup options={statusOptions} value={status} onChange={value => router.setParams({ durum: value })}
          horizontal label="Durum filtresi" />
      </View>
      <View style={styles.filter}>
        <Label variant="smallStrong" tone="muted">Sıralama</Label>
        <ChipGroup options={sortOptions} value={sort} onChange={setSort} />
      </View>
      {!!reports.length && (
        <View style={layout.spread}>
          <Label variant="small" tone="muted" accessibilityLiveRegion="polite">{reports.length} bildirim{next ? ' gösteriliyor' : ''}</Label>
          {hasFilters && <Button title="Filtreleri sıfırla" variant="quiet" compact onPress={resetFilters} />}
        </View>
      )}
      {error && <QueryProblem error={error} reload={reload} />}
    </View>
  );
  const empty = loading ? <Loading /> : !error && (
    <StateCard icon="manage-search" title={hasFilters ? 'Eşleşen bildirim yok' : 'Henüz bildirim yok'}
      detail={hasFilters ? 'Başka bir arama veya filtre deneyin.' : 'Kampüsteki bir sorunu fotoğraf ve konumla kaydedebilirsiniz.'}
      action={hasFilters && <Button title="Filtreleri sıfırla" variant="secondary" onPress={resetFilters} />} />
  );

  return (
    <Page tab scroll={false}>
      <FlatList
        data={reports} renderItem={renderReport} keyExtractor={keyExtractor}
        initialNumToRender={8} windowSize={7}
        ListHeaderComponent={header} ListEmptyComponent={empty}
        ListFooterComponent={next ? (
          <View style={styles.footer}>
            {pages?.error && <Callout warning title="Sonraki bildirimler yüklenemedi." />}
            <Button title="Daha fazla yükle" icon="expand-more" variant="secondary"
              onPress={loadMore} busy={pages?.loading} disabled={loading} />
          </View>
        ) : null}
        contentContainerStyle={[layout.content, styles.list]}
        ItemSeparatorComponent={ReportSeparator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={Boolean(data && loading)}
        onRefresh={reload}
      />
    </Page>
  );
}

function ReportSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  header: { gap: 12, paddingBottom: 14 },
  filter: { gap: 5 },
  list: { paddingTop: 16, paddingBottom: 24 },
  separator: { height: 8 },
  footer: { paddingTop: 12, gap: 8 },
});
