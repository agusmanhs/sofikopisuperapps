import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  SafeAreaView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Image,
  Dimensions,
  StatusBar,
  Alert,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { COLORS } from "../constants/colors";
import { AppHeader } from "../components/AppHeader";
import { tokenService } from "../services/tokenService";
import { authService, resolveMediaUrl } from "../services/authService";
import { AbsensiRecord } from "../types/api";

const { width } = Dimensions.get("window");
// Dibatasi 380 agar popup foto tetap muat di iPad (termasuk landscape)
const FRAME_WIDTH = Math.min(width * 0.85, 380);

// Interface State
interface PhotoPreview {
  url: string;
  type: "Masuk" | "Pulang";
  date: string;
  time: string;
}

export const HistoryScreen = () => {
  const [data, setData] = useState<AbsensiRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoPreview | null>(null);
  const [photoStatus, setPhotoStatus] = useState<"loading" | "loaded" | "error">("loading");

  const openPhoto = (photo: PhotoPreview) => {
    setPhotoStatus("loading");
    setSelectedPhoto(photo);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const token = await tokenService.getToken();
      if (token) {
        const response = await authService.getHistory(token);
        setData(response.data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchHistory();
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    };
    return new Date(dateString).toLocaleDateString("id-ID", options);
  };

  const getStatusColor = (status: string) => {
    if (status.toLowerCase().includes("terlambat")) return "#E74C3C";
    if (status.toLowerCase().includes("izin")) return COLORS.info;
    return COLORS.success;
  };

  const PhotoButton = ({
    url,
    type,
    item,
  }: {
    url: string | null;
    type: "Masuk" | "Pulang";
    item: AbsensiRecord;
  }) => {
    const time = type === "Masuk" ? item.jam_masuk : item.jam_pulang;
    if (!time) return null; // belum absen / izin → tidak ada foto

    const photoUrl = resolveMediaUrl(url);
    return (
      <TouchableOpacity
        style={[styles.photoButton, !photoUrl && styles.photoButtonEmpty]}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityRole="button"
        accessibilityLabel={`Lihat foto absen ${type.toLowerCase()}`}
        onPress={() =>
          photoUrl
            ? openPhoto({ url: photoUrl, type, date: item.tanggal, time })
            : Alert.alert(
                "Foto tidak tersedia",
                `Tidak ada foto absen ${type.toLowerCase()} untuk tanggal ini.`
              )
        }
      >
        <Ionicons
          name={photoUrl ? "image" : "image-outline"}
          size={20}
          color={photoUrl ? COLORS.primary : COLORS.textSecondary}
        />
      </TouchableOpacity>
    );
  };

  const renderItem = ({ item }: { item: AbsensiRecord }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.dateText}>{formatDate(item.tanggal)}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) + "20" },
          ]}
        >
          <Text
            style={[styles.statusText, { color: getStatusColor(item.status) }]}
          >
            {item.status}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.timelineContainer}>
        {/* JAM MASUK */}
        <View style={styles.timeRow}>
          <View style={styles.iconWrapper}>
            <View style={[styles.dot, { backgroundColor: COLORS.success }]} />
            <View style={styles.line} />
          </View>
          <View style={styles.timeContent}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.labelTime}>Jam Masuk</Text>
                <Text style={styles.timeValue}>{item.jam_masuk || "--:--"} WITA</Text>
              </View>
              <PhotoButton url={item.foto_masuk_url} type="Masuk" item={item} />
            </View>
            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color={COLORS.textSecondary}
              />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.lokasi_masuk}
              </Text>
            </View>
          </View>
        </View>

        {/* JAM PULANG */}
        <View style={styles.timeRow}>
          <View style={styles.iconWrapper}>
            <View style={[styles.dot, { backgroundColor: COLORS.primary }]} />
          </View>
          <View style={styles.timeContent}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.labelTime}>Jam Pulang</Text>
                <Text style={styles.timeValue}>
                  {item.jam_pulang || "--:--"} WITA
                </Text>
              </View>
              <PhotoButton
                url={item.foto_pulang_url}
                type="Pulang"
                item={item}
              />
            </View>
            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color={COLORS.textSecondary}
              />
              <Text style={styles.locationText} numberOfLines={1}>
                {item.lokasi_pulang || "-"}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <Ionicons name="timer-outline" size={16} color={COLORS.textSecondary} />
        <Text style={styles.durationText}>
          Total Jam Kerja: {item.durasi_kerja}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <AppHeader title="Riwayat Absensi" />

      {/* --- MODAL FOTO --- */}
      <Modal
        visible={!!selectedPhoto}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.closeArea}
            onPress={() => setSelectedPhoto(null)}
          />
          <View style={styles.polaroidFrame}>
            <View style={styles.frameHeader}>
              <Ionicons name="scan-circle" size={24} color={COLORS.primary} />
              <Text style={styles.frameTitle}>
                BUKTI ABSENSI {selectedPhoto?.type.toUpperCase()}
              </Text>
            </View>
            {selectedPhoto && (
              <View style={styles.frameImage}>
                {photoStatus !== "error" && (
                  <Image
                    source={{ uri: selectedPhoto.url }}
                    style={StyleSheet.absoluteFill}
                    resizeMode="contain"
                    onLoad={() => setPhotoStatus("loaded")}
                    onError={() => setPhotoStatus("error")}
                  />
                )}
                {photoStatus === "loading" && (
                  <ActivityIndicator size="large" color={COLORS.primary} />
                )}
                {photoStatus === "error" && (
                  <>
                    <Ionicons name="image-outline" size={48} color="#bbb" />
                    <Text style={styles.photoErrorText}>Foto gagal dimuat</Text>
                  </>
                )}
              </View>
            )}
            <View style={styles.frameFooter}>
              <View>
                <Text style={styles.frameLabel}>TANGGAL</Text>
                <Text style={styles.frameValue}>
                  {selectedPhoto ? formatDate(selectedPhoto.date) : "-"}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.frameLabel}>
                  JAM {selectedPhoto?.type.toUpperCase()}
                </Text>
                <Text style={[styles.frameValue, { color: COLORS.primary }]}>
                  {selectedPhoto?.time} WITA
                </Text>
              </View>
            </View>
            <View style={styles.watermark}>
              <Text style={styles.watermarkText}>
                Verified by abSenin System
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.closeButtonBottom}
            onPress={() => setSelectedPhoto(null)}
          >
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>
        </View>
      </Modal>

      {/* --- LIST DATA --- */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          // Padding atas untuk memberi ruang di bawah header lengkung
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons
                name="folder-open-outline"
                size={50}
                color="#ccc"
                style={{ marginBottom: 10 }}
              />
              <Text style={styles.emptyText}>
                Belum ada data absensi bulan ini.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F2F5F9" },

  // LIST CONTENT
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 20, // Jarak dari header
    paddingBottom: 100, // Jarak bawah untuk tab bar
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },

  // CARD STYLES (Sama seperti sebelumnya)
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dateText: { fontSize: 14, fontWeight: "bold", color: COLORS.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusText: { fontSize: 10, fontWeight: "bold", textTransform: "uppercase" },
  divider: { height: 1, backgroundColor: "#f0f0f0", marginVertical: 12 },

  // TIMELINE
  timelineContainer: { marginLeft: 5 },
  timeRow: { flexDirection: "row", minHeight: 60 },
  iconWrapper: { alignItems: "center", width: 20, marginRight: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  line: { width: 1, flex: 1, backgroundColor: "#ddd", marginVertical: 4 },
  timeContent: { flex: 1, paddingBottom: 15 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  labelTime: { fontSize: 12, color: COLORS.textSecondary },
  timeValue: { fontSize: 14, fontWeight: "bold", color: COLORS.text },
  locationRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  locationText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginLeft: 4,
    flex: 1,
  },

  photoButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primary + "10",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primary + "30",
  },
  photoButtonEmpty: { backgroundColor: "#f5f5f5", borderColor: "#e5e5e5" },
  photoErrorText: { marginTop: 8, fontSize: 12, color: COLORS.textSecondary },

  cardFooter: {
    marginTop: 5,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
    padding: 10,
    borderRadius: 8,
  },
  durationText: {
    fontSize: 12,
    color: COLORS.text,
    marginLeft: 8,
    fontWeight: "500",
  },
  emptyText: {
    color: COLORS.textSecondary,
    marginTop: 20,
    fontStyle: "italic",
  },

  // MODAL STYLES (Polaroid)
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  closeArea: { ...StyleSheet.absoluteFillObject, zIndex: 1 },
  polaroidFrame: {
    width: FRAME_WIDTH,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 15,
    zIndex: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  frameHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    paddingBottom: 10,
  },
  frameTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: COLORS.text,
    marginLeft: 8,
    letterSpacing: 1,
  },
  frameImage: {
    width: "100%",
    height: FRAME_WIDTH * 1.2,
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f0f0f0",
  },
  frameFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
    paddingHorizontal: 5,
  },
  frameLabel: {
    fontSize: 10,
    color: "#888",
    fontWeight: "600",
    marginBottom: 2,
  },
  frameValue: { fontSize: 14, fontWeight: "bold", color: "#333" },
  watermark: { marginTop: 15, alignItems: "center" },
  watermarkText: { fontSize: 10, color: "#ccc", fontStyle: "italic" },
  closeButtonBottom: {
    marginTop: 30,
    backgroundColor: "rgba(255,255,255,0.2)",
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
});
