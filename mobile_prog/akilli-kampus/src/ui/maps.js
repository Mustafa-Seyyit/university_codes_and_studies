import { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { regionFor } from '../domain/reports.mjs';
import { usePalette } from './theme';

export const defaultRegion = { latitude: 39.1, longitude: 35.1, latitudeDelta: 16, longitudeDelta: 25 };

export const MapFrame = forwardRef(function MapFrame({ children, style, ...props }, ref) {
  const palette = usePalette();
  return (
    <View style={[styles.frame, { backgroundColor: palette.track, borderColor: palette.border }, style]}>
      <MapView ref={ref} style={StyleSheet.absoluteFill} toolbarEnabled={false} pitchEnabled={false}
        rotateEnabled={false} {...props}>
        {children}
      </MapView>
    </View>
  );
});

export function ReportMap({ report }) {
  return (
    <MapFrame accessibilityLabel="Bildirim konumu haritası" initialRegion={regionFor([report.coordinates])} style={styles.detail}>
      <Marker title={report.title} coordinate={report.coordinates} />
    </MapFrame>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  detail: { height: 240, width: '100%' },
});
