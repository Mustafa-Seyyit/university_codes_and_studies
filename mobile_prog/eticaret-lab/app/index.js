import React, { useEffect, useState } from "react";
import { useSepet } from "../context/SepetContext";

import {
  View,
  Text,
  TextInput,
  FlatList,
  ActivityIndicator,
  Pressable,
  StyleSheet,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import UrunKarti from "../components/UrunKarti";

export default function AnaSayfa() {
  const router = useRouter();

  const [urunler, setUrunler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hata, setHata] = useState("");

  const [arama, setArama] = useState("");
  const [tekrarSayisi, setTekrarSayisi] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function urunleriGetir() {
      try {
        setYukleniyor(true);
        setHata("");

        const url =
          arama.trim() === ""
            ? "https://dummyjson.com/products?limit=20"
            : `https://dummyjson.com/products/search?q=${encodeURIComponent(arama.trim())}`;

        const cevap = await fetch(url, {
          signal: controller.signal,
        });

        if (!cevap.ok) {
          throw new Error("Ürünler alınamadı.");
        }

        const veri = await cevap.json();

        if (!controller.signal.aborted) {
          setUrunler(veri.products);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setHata(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setYukleniyor(false);
        }
      }
    }

    urunleriGetir();

    return () => controller.abort();
  }, [arama, tekrarSayisi]);

  const { toplamAdet } = useSepet();

  return (
    <SafeAreaView style={styles.container} edges={["bottom", "left", "right"]}>
      <View style={styles.ustAlan}>
        <Text style={styles.baslik}>E-Ticaret Mağazam</Text>

        <Pressable
          style={styles.sepetButon}
          onPress={() => router.push("/sepet")}
        >
          <Text style={styles.butonYazi}>Sepetim ({toplamAdet})</Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.aramaKutusu}
        placeholder="Ürün ara..."
        value={arama}
        onChangeText={setArama}
      />

      {yukleniyor ? (
        <ActivityIndicator
          size="large"
          color="#2563eb"
          style={styles.yukleme}
        />
      ) : hata ? (
        <View style={styles.mesajAlani}>
          <Text style={styles.hata}>{hata}</Text>

          <Pressable
            style={styles.tekrarButon}
            onPress={() => setTekrarSayisi((sayi) => sayi + 1)}
          >
            <Text style={styles.butonYazi}>Tekrar Dene</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={urunler}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.liste}
          ListEmptyComponent={<Text>Gösterilecek ürün bulunamadı.</Text>}
          renderItem={({ item }) => (
            <UrunKarti
              urun={item}
              onPress={() => router.push(`/urun/${item.id}`)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f3f4f6",
  },

  ustAlan: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },

  baslik: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#111827",
    flex: 1,
  },

  sepetButon: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },

  butonYazi: {
    color: "#ffffff",
    fontWeight: "bold",
  },

  liste: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  yukleme: {
    flex: 1,
    justifyContent: "center",
  },

  mesajAlani: {
    alignItems: "center",
    marginTop: 40,
    padding: 16,
  },

  hata: {
    color: "#dc2626",
    marginBottom: 16,
    textAlign: "center",
  },

  tekrarButon: {
    backgroundColor: "#2563eb",
    padding: 12,
    borderRadius: 8,
  },

  aramaKutusu: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 10,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#111827",
  },
});
