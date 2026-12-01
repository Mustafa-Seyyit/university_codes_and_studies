import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';
import { parseCoordinateText, regionFor, toCoordinates } from '../domain/reports.mjs';
import { Button, Callout, Field, FieldError, Label, layout } from './components';
import { MapFrame, defaultRegion } from './maps';

export function LocationEditor({ coordinates, onChange, disabled }) {
  const [mode, setMode] = useState(null);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [error, setError] = useState('');

  function enterCoordinates() {
    setLat(coordinates ? String(coordinates.latitude) : '');
    setLon(coordinates ? String(coordinates.longitude) : '');
    setError('');
    setMode(mode === 'manual' ? null : 'manual');
  }

  function saveCoordinates() {
    const result = toCoordinates({ latitude: parseCoordinateText(lat), longitude: parseCoordinateText(lon) });
    if (!result) {
      setError('Enlem −90 ile 90, boylam −180 ile 180 arasında olmalı.');
      return;
    }
    onChange(result);
    setMode(null);
  }

  function pickOnMap(event) {
    const result = toCoordinates(event.nativeEvent.coordinate);
    if (result) onChange(result);
  }

  return (
    <>
      <View style={layout.horizontal}>
        <Button title={mode === 'map' ? 'Haritayı kapat' : 'Haritada seç'} icon="map" variant="secondary" compact
          disabled={disabled} onPress={() => setMode(mode === 'map' ? null : 'map')} />
        <Button title={mode === 'manual' ? 'Alanları kapat' : 'Koordinat gir'} icon="edit-location" variant="secondary" compact
          disabled={disabled} onPress={enterCoordinates} />
      </View>
      {mode === 'map' && (
        <>
          <Label tone="muted" variant="small">Yakınlaştırın ve sorunun olduğu noktaya dokunun.</Label>
          <MapFrame accessibilityLabel="Konum seçme haritası" initialRegion={coordinates ? regionFor([coordinates]) : defaultRegion}
            onPress={disabled ? undefined : pickOnMap} style={styles.map}>
            {coordinates && <Marker coordinate={coordinates} draggable={!disabled} onDragEnd={pickOnMap} />}
          </MapFrame>
        </>
      )}
      {mode === 'manual' && (
        <>
          <Field label="Enlem" value={lat} onChangeText={setLat} placeholder="41,200000"
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'} editable={!disabled} maxLength={32} />
          <Field label="Boylam" value={lon} onChangeText={setLon} placeholder="32,650000"
            keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default'} editable={!disabled} maxLength={32} />
          <FieldError>{error}</FieldError>
          <Button title="Koordinatları kullan" variant="secondary" disabled={disabled} onPress={saveCoordinates} />
        </>
      )}
    </>
  );
}

export function DeviceProblem({ error, onError }) {
  if (!error) return null;
  return <Callout warning title={error.message}
    action={error.settings && <Button title="Ayarları aç" icon="settings" variant="secondary" compact
      onPress={() => Linking.openSettings().catch(() => onError({ message: 'Cihaz ayarları açılamadı.' }))} />} />;
}

const styles = StyleSheet.create({ map: { height: 250 } });
