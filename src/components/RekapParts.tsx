import React, { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { COLORS } from "../constants/colors";
import { resolveMediaUrl } from "../services/authService";
import { RekapPegawai } from "../types/api";

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export const namaBulan = (bulan: number, tahun: number) => `${BULAN[bulan - 1]} ${tahun}`;

// "2026-12-05" → "Sabtu, 5 Desember" (dipecah manual agar tidak bergeser karena zona waktu)
export const tanggalPanjang = (tanggal: string) => {
  const [y, m, d] = tanggal.split("-").map(Number);
  return `${HARI[new Date(y, m - 1, d).getDay()]}, ${d} ${BULAN[m - 1]}`;
};

export const jamKerja = (menit: number) => {
  const sisa = menit % 60;
  return `${Math.floor(menit / 60)} jam${sisa > 0 ? ` ${sisa} menit` : ""}`;
};

// Batas warna sama dengan halaman rekap di web
export const warnaPersen = (persen: number) => {
  if (persen >= 90) return COLORS.success;
  if (persen >= 75) return COLORS.info;
  if (persen >= 50) return COLORS.warning;
  return "#EB5757";
};

export const PegawaiAvatar = ({ pegawai }: { pegawai: RekapPegawai }) => {
  const [gagal, setGagal] = useState(false);
  // Avatar default backend tidak dipakai; tampilkan inisial
  const url = pegawai.foto_url?.includes("/storage/") ? resolveMediaUrl(pegawai.foto_url) : null;
  if (url && !gagal) {
    return <Image source={{ uri: url }} style={styles.avatar} onError={() => setGagal(true)} />;
  }
  const inisial = pegawai.nama.trim().split(/\s+/).slice(0, 2).map((n) => n[0]).join("").toUpperCase();
  return (
    <View style={[styles.avatar, styles.avatarFallback]}>
      <Text style={styles.avatarText}>{inisial}</Text>
    </View>
  );
};

export const RekapAngka = ({ pegawai }: { pegawai: RekapPegawai }) => (
  <View style={styles.angkaRow}>
    {[
      { label: "Hadir", nilai: pegawai.hadir, warna: COLORS.success },
      { label: "Telat", nilai: pegawai.terlambat, warna: COLORS.warning },
      { label: "Izin", nilai: pegawai.izin, warna: COLORS.info },
      { label: "Alpha", nilai: pegawai.alfa, warna: "#EB5757" },
    ].map((a) => (
      <View key={a.label} style={styles.angkaItem}>
        <Text style={[styles.angkaNilai, { color: a.warna }]}>{a.nilai}</Text>
        <Text style={styles.angkaLabel}>{a.label}</Text>
      </View>
    ))}
  </View>
);

export const PersenBar = ({ persen }: { persen: number }) => (
  <View style={styles.persenRow}>
    <View style={styles.persenTrack}>
      <View
        style={[
          styles.persenFill,
          { width: `${Math.min(100, Math.max(0, persen))}%`, backgroundColor: warnaPersen(persen) },
        ]}
      />
    </View>
    <Text style={[styles.persenText, { color: warnaPersen(persen) }]}>
      {String(persen).replace(".", ",")}%
    </Text>
  </View>
);

export const PesanKosong = ({
  icon,
  pesan,
  onRetry,
}: {
  icon: string;
  pesan: string;
  onRetry?: () => void;
}) => (
  <View style={styles.kosong}>
    <Ionicons name={icon} size={48} color="#ccc" />
    <Text style={styles.kosongText}>{pesan}</Text>
    {onRetry && (
      <TouchableOpacity style={styles.retryBtn} onPress={onRetry} activeOpacity={0.85}>
        <Text style={styles.retryText}>Coba Lagi</Text>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#eee" },
  avatarFallback: {
    backgroundColor: COLORS.primary + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: COLORS.primary, fontWeight: "bold", fontSize: 15 },
  angkaRow: { flexDirection: "row", marginTop: 14 },
  angkaItem: { flex: 1, alignItems: "center" },
  angkaNilai: { fontSize: 18, fontWeight: "bold" },
  angkaLabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  persenRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  persenTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#eee",
    overflow: "hidden",
  },
  persenFill: { height: 6, borderRadius: 3 },
  persenText: { fontSize: 12, fontWeight: "bold", marginLeft: 10 },
  kosong: { alignItems: "center", paddingVertical: 60, paddingHorizontal: 24, gap: 12 },
  kosongText: { color: "#999", fontSize: 14, textAlign: "center" },
  retryBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryText: { color: "#fff", fontWeight: "bold", fontSize: 14 },
});
