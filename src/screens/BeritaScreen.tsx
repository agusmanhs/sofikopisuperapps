import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { AppHeader } from "../components/AppHeader";
import { NewsDetailModal, stripHtml } from "../components/NewsDetailModal";
import { COLORS } from "../constants/colors";
import { authService, resolveMediaUrl } from "../services/authService";
import { tokenService } from "../services/tokenService";
import { InformasiRecord } from "../types/api";

const BeritaCard = ({ item, onPress }: { item: InformasiRecord; onPress: () => void }) => {
  const [imgError, setImgError] = useState(false);
  const imgUrl = resolveMediaUrl(item.gambar_url);

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={onPress}>
      {imgUrl && !imgError ? (
        <Image source={{ uri: imgUrl }} style={styles.thumb} onError={() => setImgError(true)} />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Ionicons name="newspaper-outline" size={28} color="#fff" />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.judul}</Text>
        <Text style={styles.cardExcerpt} numberOfLines={2}>
          {stripHtml(item.isi ?? "").replace(/\s+/g, " ")}
        </Text>
        <View style={styles.cardFooter}>
          <Ionicons name="time-outline" size={12} color="#888" />
          <Text style={styles.cardDate}>{item.created_at_human}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const BeritaScreen = ({ navigation }: any) => {
  const [items, setItems] = useState<InformasiRecord[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState(false);
  const [selected, setSelected] = useState<InformasiRecord | null>(null);
  // Nomor permintaan terakhir: jawaban lama diabaikan jika daftar sudah dimuat ulang
  const requestId = useRef(0);

  const load = useCallback(async (target: number) => {
    const id = ++requestId.current;
    setError(null);
    setMoreError(false);
    try {
      const token = await tokenService.getToken();
      if (!token) throw new Error("Sesi berakhir. Silakan login kembali.");
      const { data } = await authService.getInformasi(token, target);
      if (id !== requestId.current) return;
      setItems((prev) => {
        if (target === 1) return data.data;
        // Berita baru bisa menggeser halaman, jadi buang yang sudah tampil
        const ada = new Set(prev.map((n) => n.id));
        return [...prev, ...data.data.filter((n) => !ada.has(n.id))];
      });
      setPage(data.current_page);
      setLastPage(data.last_page);
    } catch (e: any) {
      if (id !== requestId.current) return;
      if (target === 1) setError(e.message || "Gagal memuat berita.");
      else setMoreError(true);
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  const reload = () => {
    setLoading(true);
    load(1);
  };

  const loadMore = () => {
    if (loading || refreshing || loadingMore || page >= lastPage) return;
    setLoadingMore(true);
    load(page + 1);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <AppHeader title="Berita" onBack={() => navigation.goBack()} />

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={error ? [] : items}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <BeritaCard item={item} onPress={() => setSelected(item)} />}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (!moreError) loadMore();
          }}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(1);
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons
                name={error ? "cloud-offline-outline" : "newspaper-outline"}
                size={48}
                color="#ccc"
              />
              <Text style={styles.emptyText}>{error ?? "Belum ada berita."}</Text>
              {error && (
                <TouchableOpacity style={styles.retryBtn} onPress={reload} activeOpacity={0.85}>
                  <Text style={styles.retryText}>Coba Lagi</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 16 }} />
            ) : moreError ? (
              <TouchableOpacity style={styles.moreError} onPress={loadMore}>
                <Text style={styles.moreErrorText}>Gagal memuat. Ketuk untuk coba lagi.</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}

      <NewsDetailModal item={selected} onClose={() => setSelected(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: 16, paddingBottom: 40 },
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  thumb: { width: 92, height: 92, borderRadius: 12, backgroundColor: "#eee" },
  thumbPlaceholder: {
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  cardBody: { flex: 1, marginLeft: 12, justifyContent: "space-between" },
  cardTitle: { fontSize: 14, lineHeight: 19, fontWeight: "bold", color: COLORS.text },
  cardExcerpt: { fontSize: 12, lineHeight: 17, color: COLORS.textSecondary, marginTop: 2 },
  cardFooter: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  cardDate: { fontSize: 11, color: "#888", marginLeft: 4 },
  emptyBox: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { color: "#999", fontSize: 14, textAlign: "center" },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryText: { color: "#fff", fontWeight: "bold", fontSize: 14 },
  moreError: { paddingVertical: 16, alignItems: "center" },
  moreErrorText: { color: COLORS.primary, fontSize: 13, fontWeight: "600" },
});
