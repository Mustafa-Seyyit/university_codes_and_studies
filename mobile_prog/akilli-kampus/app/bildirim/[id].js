import { useCallback, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Linking, ScrollView, Share, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ReportError } from '../../src/data/repository.mjs';
import { categoryFor, formatDate, mapUrl, priorityFor, shareText, statuses, statusFor } from '../../src/domain/reports.mjs';
import { getRepository } from '../../src/native/reports';
import {
  Button, Callout, Card, ChipGroup, Label, Loading, Page, QueryProblem, ReportPhoto, SectionTitle,
  StateCard, StatusPill, layout,
} from '../../src/ui/components';
import { ReportMap } from '../../src/ui/maps';
import { backOrList } from '../../src/ui/routes';
import { useReportQuery } from '../../src/ui/useReportQuery';

export default function ReportDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const { data: report, error, loading, reload } = useReportQuery(useCallback(repository => repository.report(id), [id]));
  const [problem, setProblem] = useState('');
  const [pending, setPending] = useState(null);
  const lock = useRef(false);

  async function run(kind, action, fallback) {
    if (lock.current) return;
    lock.current = true;
    setPending(kind);
    setProblem('');
    try {
      await action();
    } catch (issue) {
      setProblem(issue instanceof ReportError ? issue.message : fallback);
    } finally {
      lock.current = false;
      setPending(null);
    }
  }

  function changeStatus(status) {
    if (status === report.status) return;
    run('status', async () => {
      await (await getRepository()).setStatus(report.id, status);
      reload();
    }, 'Durum güncellenemedi.');
  }

  function deleteReport() {
    Alert.alert('Bildirim silinsin mi?', 'Bildirim, fotoğrafları ve durum geçmişiyle birlikte silinir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => run('remove', async () => {
        await (await getRepository()).remove(report.id);
        backOrList(router);
      }, 'Bildirim silinemedi.') },
    ]);
  }

  if (!report) return <Page>
    {error ? <QueryProblem error={error} reload={reload} /> : loading ? <Loading /> : (
      <StateCard title="Bildirim bulunamadı" icon="search-off"
        action={<Button title="Geri dön" onPress={() => backOrList(router)} />} />
    )}
  </Page>;

  const category = categoryFor(report.category);
  const link = mapUrl(report.coordinates);
  const photoWidth = Math.min(460, width - 40);
  return (
    <Page>
      {error && <QueryProblem error={error} reload={reload} />}
      <Card>
        <View style={layout.spread}>
          <Label variant="smallStrong" tone="accent">{category.label}</Label>
          <StatusPill status={report.status} />
        </View>
        <Label variant="headline" accessibilityRole="header">{report.title}</Label>
        <Label>{report.description || 'Açıklama kaydedilmemiş.'}</Label>
        <Label variant="small" tone="muted">{formatDate(report.createdAt)} · {priorityFor(report.priority).label} öncelik</Label>
        <View style={layout.horizontal}>
          <Button title="Düzenle" icon="edit" variant="secondary" compact disabled={Boolean(pending)}
            onPress={() => router.push({ pathname: '/bildirim/duzenle', params: { id: report.id } })} />
          <Button title="Paylaş" icon="share" variant="secondary" compact busy={pending === 'share'}
            disabled={Boolean(pending && pending !== 'share')}
            onPress={() => run('share', () => Share.share({ message: shareText(report) }), 'Paylaşım menüsü açılamadı.')} />
        </View>
      </Card>

      {problem ? <Callout warning title={problem} /> : null}
      <Card>
        <View style={layout.spread}>
          <SectionTitle>Durum takibi</SectionTitle>
          {pending === 'status' && <Label variant="small" tone="muted">Güncelleniyor…</Label>}
        </View>
        <ChipGroup options={statuses} value={report.status} onChange={changeStatus} disabled={Boolean(pending || loading)} />
        {report.history.map(event => (
          <View key={event.sequence} style={layout.spread}>
            <Label variant="smallStrong">{statusFor(event.status).label}</Label>
            <Label variant="small" tone="muted">{formatDate(event.recordedAt)}</Label>
          </View>
        ))}
      </Card>

      <View style={layout.group}>
        <SectionTitle>Fotoğraflar</SectionTitle>
        {report.photos.length ? (
          <ScrollView horizontal={report.photos.length > 1} showsHorizontalScrollIndicator={report.photos.length > 1}
            contentContainerStyle={styles.gallery} accessibilityLabel="Bildirim fotoğrafları">
            {report.photos.map((path, index) => (
              <ReportPhoto key={path} path={path} label={(index + 1) + '. bildirim fotoğrafı'}
                style={[styles.photo, { width: report.photos.length === 1 ? '100%' : photoWidth }]} />
            ))}
          </ScrollView>
        ) : <Callout icon="hide-image" title="Bu kaydın fotoğrafı bulunamadı." />}
      </View>
      <Card>
        <SectionTitle>Konum</SectionTitle>
        {report.coordinates ? (
          <>
            <Label>{report.address || 'Adres bilgisi yok'}</Label>
            <Label tone="muted" variant="small">
              {report.coordinates.latitude.toFixed(6)}, {report.coordinates.longitude.toFixed(6)}
              {report.coordinates.accuracy !== null && '  ·  ±' + Math.round(report.coordinates.accuracy) + ' m'}
            </Label>
            <ReportMap key={link} report={report} />
            <Button title="Harita uygulamasında aç" variant="secondary" icon="open-in-new"
              busy={pending === 'map'} disabled={Boolean(pending && pending !== 'map')}
              onPress={() => run('map', () => Linking.openURL(link), 'Harita bağlantısı açılamadı.')} />
          </>
        ) : <Label tone="muted">Bu kaydın konumu bulunmuyor.</Label>}
      </Card>

      <Button title={pending === 'remove' ? 'Siliniyor…' : 'Bildirimi sil'} icon="delete-outline" variant="danger"
        busy={pending === 'remove'} disabled={Boolean(pending && pending !== 'remove')} onPress={deleteReport} />
    </Page>
  );
}
const styles = StyleSheet.create({
  gallery: { gap: 8 },
  photo: { height: 235 },
});
