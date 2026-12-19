import { View, StyleSheet } from 'react-native';

import { Ionicons } from '@expo/vector-icons';

import { useActivities } from '../../hooks/useFitTrack';

import { kisiselRekorlariHesapla } from '../../utils/records';

import { sureFormatla, sayiFormatla } from '../../utils/calculations';

import {
  Sayfa,
  Baslik,
  Yazi,
  Kart,
  Yukleniyor,
} from '../../components/UI';

import { COLORS } from '../../constants/theme';

function RekorKarti({ icon, title, value, detail, color }) {
  return (
    <Kart style={{ backgroundColor: color }}>

      <View style={styles.header}>
        <Ionicons
          name={icon}
          size={26}
          color={COLORS.primary}
        />

        <Yazi bold style={{ fontSize: 17, color: COLORS.text }}>
          {title}
        </Yazi>
      </View>

      <Yazi bold style={{ fontSize: 28, color: COLORS.text }}>
        {value}
      </Yazi>

      <Yazi style={{ color: COLORS.text }}>
        {detail}
      </Yazi>

    </Kart>
  );
}

export default function Rekorlar() {
  const {
    data: activities,
    loading,
    error,
  } = useActivities();

  if (loading) return <Yukleniyor />;

  const records = kisiselRekorlariHesapla(activities);

  return (
    <Sayfa>

      <Baslik>Kişisel rekorlarım</Baslik>

      <Yazi>
        Şimdiye kadar ulaştığın en yüksek performans değerleri.
      </Yazi>

      {error && (
        <Yazi style={{ color: COLORS.danger }}>
          Kişisel rekorlar yüklenemedi.
        </Yazi>
      )}

      {activities.length === 0 ? (
        <Kart style={{ backgroundColor: COLORS.lavender }}>
          <Yazi bold style={{ color: COLORS.text }}>
            Henüz aktivite kaydı bulunmuyor.
          </Yazi>
          <Yazi style={{ color: COLORS.text }}>
            İlk aktiviteni kaydettiğinde en uzun süre, en uzun mesafe, en yüksek günlük adım ve en uzun seri rekorların burada hesaplanacaktır.
          </Yazi>
        </Kart>
      ) : (
        <>
          <RekorKarti
            icon="time-outline"
            title="En uzun süreli aktivite"
            value={
              records.longestDuration
                ? sureFormatla(records.longestDuration.duration)
                : 'Kayıt yok'
            }
            detail={
              records.longestDuration
                ? `${records.longestDuration.type} · ${records.longestDuration.date}`
                : 'Henüz süresi kaydedilmiş aktivite yok.'
            }
            color={COLORS.lavender}
          />

          <RekorKarti
            icon="navigate-outline"
            title="En uzun mesafe"
            value={
              records.longestDistance
                ? `${records.longestDistance.distance.toFixed(2)} km`
                : 'Kayıt yok'
            }
            detail={
              records.longestDistance
                ? `${records.longestDistance.type} · ${records.longestDistance.date}`
                : 'Henüz mesafesi kaydedilmiş aktivite yok.'
            }
            color={COLORS.blue}
          />

          <RekorKarti
            icon="footsteps-outline"
            title="En yüksek günlük adım"
            value={
              records.highestDailySteps
                ? `${sayiFormatla(records.highestDailySteps.steps)} adım`
                : 'Kayıt yok'
            }
            detail={
              records.highestDailySteps
                ? `Tarih: ${records.highestDailySteps.date}`
                : 'Henüz adım kaydedilmiş gün yok.'
            }
            color={COLORS.rose}
          />

          <RekorKarti
            icon="flame-outline"
            title="En uzun aktivite serisi"
            value={
              records.longestStreak.days > 0
                ? `${records.longestStreak.days} gün`
                : '0 gün'
            }
            detail={
              records.longestStreak.days > 0
                ? `${records.longestStreak.startDate} – ${records.longestStreak.endDate}`
                : 'Ardışık aktivite serisi henüz oluşmadı.'
            }
            color={COLORS.peach}
          />
        </>
      )}

    </Sayfa>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
