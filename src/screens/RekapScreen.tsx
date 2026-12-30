import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { AppHeader } from "../components/AppHeader";
import {
  namaBulan,
  PegawaiAvatar,
  PersenBar,
  PesanKosong,
  RekapAngka,
} from "../components/RekapParts";
import { COLORS } from "../constants/colors";
import { authService } from "../services/authService";
import { tokenService } from "../services/tokenService";
import { RekapPegawai } from "../types/api";

const BATAS_TAHUN = 5; // sama dengan pilihan tahun di web

export const RekapScreen = ({ navigation }: any) => {
  // Bulan dihitung sebagai satu angka supaya mudah maju/mundur melewati tahun
  const [sekarang] = useState(() => {
    const d = new Date();
    return d.getFullYear() * 12 + d.getMonth();
  });
  const [periode, setPeriode] = useState(sekarang);
  const tahun = Math.floor(periode / 12);
  const bulan = (periode % 12) + 1;
  const palingLama = (Math.floor(sekarang / 12) - BATAS_TAHUN) * 12;

  const [data, setData] = useState<RekapPegawai[]>([]);
  const [cari, setCari] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Jawaban bulan sebelumnya diabaikan jika bulan sudah diganti
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setError(null);
    try {
      const token = await tokenService.getToken();
      if (!token) throw new Error("Sesi berakhir. Silakan login kembali.");
      const res = await authService.getRekap(token, bulan, tahun);
      if (id === requestId.current) setData(res.data.pegawai);
    } catch (e: any) {
      if (id === requestId.current) setError(e.message || "Gagal memuat rekap.");
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [bulan, tahun]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const hasil = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    if (!kata) return data;
    return data.filter((p) =>
      [p.nama, p.nip, p.divisi].some((v) => v?.toLowerCase().includes(kata)),
    );
  }, [data, cari]);

  const renderItem = ({ item }: { item: RekapPegawai }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() =>
        navigation.navigate("RekapDetail", { pegawaiId: item.id, nama: item.nama, bulan, tahun })
      }
    >
      <View style={styles.cardTop}>
        <PegawaiAvatar pegawai={item} />
        <View style={styles.cardNama}>
          <Text style={styles.nama} numberOfLines={1}>{item.nama}</Text>
          <Text style={styles.divisi} numberOfLines={1}>
            {[item.divisi, item.jabatan].filter(Boolean).join(" · ") || "-"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#ccc" />
      </View>
      <RekapAngka pegawai={item} />
      <PersenBar persen={item.persentase} />
    </TouchableOpacity>
  );

  const bisaMundur = periode > palingLama;
  const bisaMaju = periode < sekarang;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <AppHeader title="Rekap Absensi" onBack={() => navigation.goBack()} />

      <View style={styles.filter}>
        <View style={styles.bulanRow}>
          <TouchableOpacity
            style={[styles.bulanBtn, !bisaMundur && styles.nonaktif]}
            disabled={!bisaMundur}
            onPress={() => setPeriode((p) => p - 1)}
            accessibilityLabel="Bulan sebelumnya"
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <Text style={styles.bulanText}>{namaBulan(bulan, tahun)}</Text>
          <TouchableOpacity
            style={[styles.bulanBtn, !bisaMaju && styles.nonaktif]}
            disabled={!bisaMaju}
            onPress={() => setPeriode((p) => p + 1)}
            accessibilityLabel="Bulan berikutnya"
          >
            <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>
        <View style={styles.cariBox}>
          <Ionicons name="search" size={18} color="#aaa" />
          <TextInput
            style={styles.cariInput}
            placeholder="Cari nama, NIP, atau divisi"
            placeholderTextColor="#aaa"
            value={cari}
            onChangeText={setCari}
            autoCorrect={false}
          />
          {cari !== "" && (
            <TouchableOpacity onPress={() => setCari("")} hitSlop={10} accessibilityLabel="Hapus pencarian">
              <Ionicons name="close-circle" size={18} color="#bbb" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={error ? [] : hasil}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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
            !error && hasil.length > 0 ? (
              <Text style={styles.jumlah}>{hasil.length} pegawai</Text>
            ) : null
          }
          ListEmptyComponent={
            error ? (
              <PesanKosong
                icon="cloud-offline-outline"
                pesan={error}
                onRetry={() => {
                  setLoading(true);
                  load();
                }}
              />
            ) : (
              <PesanKosong
                icon="people-outline"
                pesan={cari.trim() ? "Pegawai tidak ditemukan." : "Belum ada data pegawai."}
              />
            )
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  filter: { paddingHorizontal: 16, paddingTop: 14 },
  bulanRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 6,
  },
  bulanBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primary + "10",
    justifyContent: "center",
    alignItems: "center",
  },
  nonaktif: { opacity: 0.3 },
  bulanText: { fontSize: 15, fontWeight: "bold", color: COLORS.text },
  cariBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginTop: 10,
  },
  cariInput: { flex: 1, height: 46, marginLeft: 8, fontSize: 14, color: COLORS.text },
  list: { padding: 16, paddingBottom: 40 },
  jumlah: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 10, marginLeft: 4 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "center" },
  cardNama: { flex: 1, marginHorizontal: 12 },
  nama: { fontSize: 15, fontWeight: "bold", color: COLORS.text },
  divisi: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
