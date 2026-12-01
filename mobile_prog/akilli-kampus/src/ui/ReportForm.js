import { useEffect, useMemo, useRef, useState } from 'react';
import { usePreventRemove, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Alert, Platform, Pressable, StyleSheet, View } from 'react-native';
import {
  categories, categoryFor, defaultReport, MAX_ADDRESS, MAX_DESCRIPTION, MAX_PHOTOS, MAX_TITLE,
  NEARBY_DISTANCE, priorities, suggestCategory, validateReport,
} from '../domain/reports.mjs';
import { ReportError } from '../data/repository.mjs';
import { currentCoordinates, DeviceError, recoverPhotoSelection, reverseAddress, selectPhotos } from '../native/device';
import { getRepository } from '../native/reports';
import { Button, Callout, Card, ChipGroup, Field, FieldError, Icon, Label, Page, PageHeading,
  ReportPhoto, SectionTitle, layout } from './components';
import { DeviceProblem, LocationEditor } from './LocationEditor';
import { usePalette } from './theme';

function addAssets(photos, assets) {
  const present = new Set(photos.map(photo => photo.asset?.uri).filter(Boolean));
  const added = [];
  for (const asset of assets) {
    if (asset?.uri && !present.has(asset.uri)) {
      present.add(asset.uri);
      added.push({ key: asset.uri, asset });
    }
  }
  return [...photos, ...added].slice(0, MAX_PHOTOS);
}

function knownError(error, fallback) {
  return error instanceof DeviceError || error instanceof ReportError ? error : { message: fallback };
}

export default function ReportForm({ original }) {
  const router = useRouter();
  const palette = usePalette();
  const [form, setForm] = useState(() => original ? {
    title: original.title, description: original.description, category: original.category,
    priority: original.priority, address: original.address, coordinates: original.coordinates,
  } : defaultReport);
  const [photos, setPhotos] = useState(() => original?.photos.map(path => ({ key: path, path })) ?? []);
  const [errors, setErrors] = useState({});
  const [photoProblem, setPhotoProblem] = useState(null);
  const [locationProblem, setLocationProblem] = useState(null);
  const [saveProblem, setSaveProblem] = useState(null);
  const [geocodeNotice, setGeocodeNotice] = useState(false);
  const [nearby, setNearby] = useState([]);
  const [pending, setPending] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [discarded, setDiscarded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const operation = useRef(null);
  const live = useRef(true);
  const saving = pending === 'save';
  const suggestions = useMemo(() => suggestCategory(form.title, form.description), [form.title, form.description]);
  const retained = useRef(false);

  const disablePrevention = usePreventRemove(!savedId && !discarded && (dirty || Boolean(pending)), ({ repeat }) => {
    if (operation.current) return;
    Alert.alert('Değişiklikler kaydedilmedi', 'Bu sayfadan ayrılırsanız değişiklikler silinir.', [
      { text: 'Formda kal', style: 'cancel' },
      { text: 'Vazgeç ve çık', style: 'destructive', onPress: () => { setDiscarded(true); repeat(); } },
    ]);
  });

  useEffect(() => {
    if (!savedId || retained.current) return;
    retained.current = true;
    disablePrevention();
    const destination = { pathname: '/bildirim/[id]', params: { id: savedId } };
    if (original) router.dismissTo(destination);
    else router.replace(destination);
  }, [disablePrevention, original, router, savedId]);

  useEffect(() => {
    live.current = true;
    return () => { live.current = false; };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let active = true;
    recoverPhotoSelection().then(assets => {
      if (!active || !assets.length) return;
      setPhotos(items => addAssets(items, assets));
      setDirty(true);
    }).catch(() => {
      if (active) setPhotoProblem({ message: 'Önceki fotoğraf seçimi yüklenemedi. Tekrar seçebilirsiniz.' });
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!form.coordinates || original) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const repository = await getRepository();
        const results = await repository.nearby(form.coordinates, form.category);
        if (active) setNearby(results);
      } catch {
        if (active) setNearby([]);
      }
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.category, form.coordinates, original]);

  function edit(field, value) {
    setForm(previous => ({ ...previous, [field]: value }));
    setDirty(true);
    setErrors(previous => ({ ...previous, [field]: undefined }));
    setSaveProblem(null);
    if (field === 'category') setNearby([]);
  }

  function chooseCoordinates(coordinates) {
    setForm(previous => ({ ...previous, coordinates, address: '' }));
    setDirty(true);
    setNearby([]);
    setLocationProblem(null);
    setGeocodeNotice(false);
    setErrors(previous => ({ ...previous, coordinates: undefined, address: undefined }));
    setSaveProblem(null);
  }

  async function run(kind, action, onError) {
    if (operation.current) return;
    operation.current = kind;
    setPending(kind);
    try {
      await action();
    } catch (error) {
      if (live.current) onError(error);
    } finally {
      operation.current = null;
      if (live.current) setPending(null);
    }
  }

  function pick(source) {
    if (photos.length >= MAX_PHOTOS) return;
    run(source, async () => {
      setPhotoProblem(null);
      const assets = await selectPhotos(source, MAX_PHOTOS - photos.length);
      if (!live.current || !assets.length) return;
      setPhotos(previous => addAssets(previous, assets));
      setDirty(true);
      setErrors(previous => ({ ...previous, photos: undefined }));
      setSaveProblem(null);
    }, error => setPhotoProblem(knownError(error, source === 'camera' ? 'Kamera açılamadı.' : 'Galeri açılamadı.')));
  }

  function removePhoto(key) {
    setPhotos(previous => previous.filter(item => item.key !== key));
    setDirty(true);
    setPhotoProblem(null);
    setSaveProblem(null);
  }

  function requestPosition() {
    run('gps', async () => {
      setLocationProblem(null);
      const coordinates = await currentCoordinates();
      if (!live.current) return;
      chooseCoordinates(coordinates);
      const address = await reverseAddress(coordinates);
      if (!live.current) return;
      edit('address', address);
      setGeocodeNotice(!address);
    }, error => setLocationProblem(knownError(error, 'Konum alınamadı. Tekrar deneyin veya haritada seçin.')));
  }

  function save() {
    if (operation.current || savedId) return;
    const { errors: nextErrors } = validateReport(form, photos.length, { original });
    setErrors(nextErrors);
    const first = Object.values(nextErrors)[0];
    if (first) {
      setSaveProblem({ message: first });
      return;
    }
    run('save', async () => {
      setSaveProblem(null);
      const repository = await getRepository();
      const id = await repository.save(form, {
        id: original?.id, kept: photos.filter(photo => photo.path).map(photo => photo.path),
        added: photos.filter(photo => photo.asset).map(photo => photo.asset),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (live.current) setSavedId(id);
    }, error => setSaveProblem(knownError(error, 'Bildirim kaydedilemedi. Cihazda boş alanı kontrol edip tekrar deneyin.')));
  }

  return (
    <Page keyboardDismissMode="on-drag" automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}>
      <PageHeading title={original ? 'Bildirimi düzenle' : 'Sorunu kaydet'}
        description={original ? null : 'Fotoğraf, açık bir açıklama ve konum ekleyin.'} />
      <Card>
        <View style={layout.spread}>
          <SectionTitle>Fotoğraflar</SectionTitle>
          <Label tone="muted" variant="smallStrong">{photos.length} / {MAX_PHOTOS}</Label>
        </View>
        {!photos.length && <ReportPhoto style={styles.photoEmpty} placeholder />}
        {!!photos.length && <View style={styles.photos}>
          {photos.map((photo, index) => (
            <View key={photo.key} style={styles.photoItem}>
              <ReportPhoto path={photo.path} uri={photo.asset?.uri} style={styles.photo}
                label={(index + 1) + '. bildirim fotoğrafı'} />
              <Pressable accessibilityRole="button" accessibilityLabel={(index + 1) + '. fotoğrafı kaldır'}
                disabled={Boolean(pending)} accessibilityState={{ disabled: Boolean(pending) }}
                onPress={() => removePhoto(photo.key)} hitSlop={4}
                style={[styles.removePhoto, { backgroundColor: palette.hero }]}>
                <Icon name="close" size={19} color={palette.heroText} />
              </Pressable>
            </View>
          ))}
        </View>}
        <View style={layout.horizontal}>
          <Button title="Kamera" icon="photo-camera" variant="secondary" onPress={() => pick('camera')}
            busy={pending === 'camera'} disabled={Boolean(pending && pending !== 'camera') || photos.length >= MAX_PHOTOS} />
          <Button title="Galeri" icon="photo-library" variant="secondary" onPress={() => pick('gallery')}
            busy={pending === 'gallery'} disabled={Boolean(pending && pending !== 'gallery') || photos.length >= MAX_PHOTOS} />
        </View>
        <FieldError>{errors.photos}</FieldError>
        <DeviceProblem error={photoProblem} onError={setPhotoProblem} />
      </Card>

      <Card>
        <SectionTitle>Sorun bilgileri</SectionTitle>
        <Field label="Başlık" error={errors.title} placeholder="Örn. Kütüphanede Wi-Fi kesintisi" value={form.title}
          onChangeText={text => edit('title', text)} maxLength={MAX_TITLE} editable={!saving} />
        <Field label="Açıklama" error={errors.description} placeholder="Sorunun nerede ve ne zaman ortaya çıktığını yazın."
          value={form.description} onChangeText={text => edit('description', text)}
          maxLength={MAX_DESCRIPTION} editable={!saving} multiline />
        <Label variant="smallStrong">Kategori</Label>
        <ChipGroup options={categories} value={form.category} onChange={value => edit('category', value)} disabled={saving} />
        <FieldError>{errors.category}</FieldError>
        {suggestions && suggestions !== form.category && (
          <Callout icon="tips-and-updates" title={'Önerilen kategori · ' + categoryFor(suggestions).label}
            action={<Button title="Öneriyi kullan" variant="secondary" compact
              disabled={saving} onPress={() => edit('category', suggestions)} />} />
        )}
        <Label variant="smallStrong">Öncelik</Label>
        <ChipGroup options={priorities} value={form.priority} onChange={value => edit('priority', value)} disabled={saving} />
        <FieldError>{errors.priority}</FieldError>
      </Card>

      <Card>
        <SectionTitle>Konum</SectionTitle>
        <Button title={pending === 'gps' ? 'Konum alınıyor…' : 'Mevcut konumumu al'} icon="my-location" variant="secondary"
          onPress={requestPosition} busy={pending === 'gps'} disabled={Boolean(pending && pending !== 'gps')} />
        <DeviceProblem error={locationProblem} onError={setLocationProblem} />
        <LocationEditor coordinates={form.coordinates} onChange={chooseCoordinates} disabled={Boolean(pending)} />
        <FieldError>{errors.coordinates}</FieldError>
        {form.coordinates && (
          <>
            <Label tone="accent" variant="smallStrong">
              {form.coordinates.latitude.toFixed(6)}, {form.coordinates.longitude.toFixed(6)}
              {form.coordinates.accuracy !== null && '  ·  ±' + Math.round(form.coordinates.accuracy) + ' m'}
            </Label>
            <Field label="Adres veya kampüs noktası (isteğe bağlı)" error={errors.address}
              help={geocodeNotice ? 'Adres bulunamadı. Koordinatlar kaydedilebilir.' : undefined}
              value={form.address} placeholder="Örn. Kütüphane, kuzey giriş"
              onChangeText={text => edit('address', text)} maxLength={MAX_ADDRESS} editable={!pending} />
          </>
        )}
        {!!nearby.length && (
          <Callout icon="location-searching" title={NEARBY_DISTANCE + ' m içinde açık bildirimler var'}
            detail={nearby.map(item => item.title + ' (' + Math.round(item.distance) + ' m)').join(' · ')} />
        )}
      </Card>
      {saveProblem && <Callout warning title={saveProblem.message} />}
      <Button title={saving ? 'Kaydediliyor…' : original ? 'Değişiklikleri kaydet' : 'Bildirimi kaydet'}
        icon="check" onPress={save} busy={saving} disabled={Boolean((pending && !saving) || savedId)} testID="save-report" />
    </Page>
  );
}

const styles = StyleSheet.create({
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoItem: { flexGrow: 1, flexBasis: '45%', minWidth: 100 },
  photo: { height: 125 },
  photoEmpty: { height: 105 },
  removePhoto: { position: 'absolute', top: 4, right: 4, width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center' },
});
