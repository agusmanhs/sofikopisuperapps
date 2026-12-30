import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AppHeader } from "../components/AppHeader";
import {
  jamKerja,
  namaBulan,
  PegawaiAvatar,
  PersenBar,
  PesanKosong,
  RekapAngka,
  tanggalPanjang,
} from "../components/RekapParts";
import { COLORS } from "../constants/colors";
import { authService } from "../services/authService";
import { tokenService } from "../services/tokenService";
import { RekapDetailResponse, RekapHarian } from "../types/api";

const warnaStatus = (h: RekapHarian) => {
  if (h.dihitung_alpha) return "#EB5757";
  if (h.status === "Terlambat") return COLORS.warning;
  if (h.status === "Tepat Waktu" || h.status === "Hadir") return COLORS.success;
  return COLORS.info; // izin, sakit, cuti, dinas
};

export const RekapDetailScreen = ({ navigation, route }: any) => {
  const { pegawaiId, nama, bulan, tahun } = route.params;
  const [data, setData] = useState<RekapDetailResponse["data"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const token = await tokenService.getToken();
      if (!token) throw new Error("Sesi berakhir. Silakan login kembali.");
      const res = await authService.getRekapDetail(token, pegawaiId, bulan, tahun);
      setData(res.data);
    } catch (e: any) {
      setError(e.message || "Gagal memuat rincian.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [pegawaiId, bulan, tahun]);

  useEffect(() => {
    load();
  }, [load]);

  const renderItem = ({ item }: { item: RekapHarian }) => {
    const warna = warnaStatus(item);
    // Ada catatan absen, tapi tetap alpha karena tidak absen pulang
    const lupaPulang = item.dihitung_alpha && !!item.jam_masuk && !item.jam_pulang;
    return (
      <View style={styles.hari}>
        <View style={styles.hariTop}>
          <Text style={styles.tanggal}>{tanggalPanjang(item.tanggal)}</Text>
          <View style={[styles.badge, { backgroundColor: warna + "20" }]}>
            <Text style={[styles.badgeText, { color: warna }]}>
              {item.dihitung_alpha ? "Alpha" : item.status}
            </Text>
          </View>
        </View>
        {(item.jam_masuk || item.jam_pulang) && (
          <Text style={styles.jam}>
            {item.jam_masuk || "--:--"} – {item.jam_pulang || "--:--"} WITA
            {item.durasi_kerja !== "-" ? `  ·  ${item.durasi_kerja}` : ""}
          </Text>
        )}
        {lupaPulang && <Text style={styles.catatan}>Tidak absen pulang</Text>}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <AppHeader title="Rincian Rekap" onBack={() => navigation.goBack()} />

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} size="large" />
      ) : error || !data ? (
        <PesanKosong
          icon="cloud-offline-outline"
          pesan={error ?? "Gagal memuat rincian."}
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      ) : (
        <FlatList
          data={data.harian}
          keyExtractor={(item, i) => `${item.tanggal}-${i}`}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={
            <>
              <View style={styles.ringkasan}>
                <View style={styles.profil}>
                  <PegawaiAvatar pegawai={data.pegawai} />
                  <View style={styles.profilText}>
                    <Text style={styles.nama} numberOfLines={2}>{nama}</Text>
                    <Text style={styles.sub}>
                      {[data.pegawai.divisi, namaBulan(bulan, tahun)].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                </View>
                <RekapAngka pegawai={data.pegawai} />
                <PersenBar persen={data.pegawai.persentase} />
                <View style={styles.totalRow}>
                  <Text style={styles.sub}>{data.pegawai.total_hari_kerja} hari kerja</Text>
                  <Text style={styles.sub}>Total {jamKerja(data.pegawai.total_menit_kerja)}</Text>
                </View>
              </View>
              <Text style={styles.judul}>Rincian Harian</Text>
            </>
          }
          ListEmptyComponent={
            <PesanKosong icon="calendar-outline" pesan="Belum ada catatan di bulan ini." />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  list: { padding: 16, paddingBottom: 40 },
  ringkasan: { backgroundColor: COLORS.white, borderRadius: 16, padding: 16, ...COLORS.cardShadow },
  profil: { flexDirection: "row", alignItems: "center" },
  profilText: { flex: 1, marginLeft: 12 },
  nama: { fontSize: 16, fontWeight: "bold", color: COLORS.text },
  sub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  judul: { fontSize: 15, fontWeight: "bold", color: COLORS.text, marginTop: 22, marginBottom: 10 },
  hari: { backgroundColor: COLORS.white, borderRadius: 12, padding: 14, marginBottom: 8 },
  hariTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  tanggal: { fontSize: 13, fontWeight: "600", color: COLORS.text },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 11, fontWeight: "bold" },
  jam: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6 },
  catatan: { fontSize: 12, color: "#EB5757", marginTop: 4 },
});
