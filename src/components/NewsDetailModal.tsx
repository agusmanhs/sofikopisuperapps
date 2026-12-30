import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { COLORS } from "../constants/colors";
import { resolveMediaUrl } from "../services/authService";
import { InformasiRecord } from "../types/api";

// Bersihkan HTML dari rich text editor jadi teks polos yang rapi
export const stripHtml = (html: string): string =>
  html
    .replace(/<\/(p|div|br|li|h[1-6])>/gi, "\n") // tutup blok → baris baru
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li>/gi, "• ") // list item → bullet
    .replace(/<[^>]+>/g, "") // hapus sisa tag
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\n{3,}/g, "\n\n") // maks 2 baris kosong
    .trim();

// Modal detail informasi — bottom sheet estetik
export const NewsDetailModal = ({
  item,
  onClose,
}: {
  item: InformasiRecord | null;
  onClose: () => void;
}) => {
  const [imgError, setImgError] = useState(false);
  const [aspect, setAspect] = useState(16 / 9); // rasio default sebelum gambar dimuat
  const imgUrl = item ? resolveMediaUrl(item.gambar_url) : null;

  useEffect(() => {
    setImgError(false);
    setAspect(16 / 9);
    if (imgUrl) {
      Image.getSize(
        imgUrl,
        (w, h) => {
          if (h > 0) setAspect(w / h); // tinggi mengikuti rasio asli → gambar tampil penuh
        },
        () => setImgError(true)
      );
    }
  }, [imgUrl]);

  if (!item) return null;
  const showImage = imgUrl && !imgError;

  return (
    <Modal
      visible={!!item}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onShow={() => setImgError(false)}
    >
      <View style={styles.modalBackdrop}>
        <TouchableOpacity
          style={styles.modalBackdropTouch}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={styles.modalSheet}>
          {/* Handle bar */}
          <View style={styles.modalHandle} />

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Gambar header */}
            {showImage ? (
              <Image
                source={{ uri: imgUrl }}
                style={[styles.modalImage, { aspectRatio: aspect }]}
                resizeMode="contain"
                onError={() => setImgError(true)}
              />
            ) : (
              <View style={[styles.modalImage, styles.modalImagePlaceholder, { height: 190 }]}>
                <Ionicons name="newspaper-outline" size={48} color="#fff" />
              </View>
            )}

            <View style={styles.modalBody}>
              <View style={styles.modalTagRow}>
                <View style={styles.modalTag}>
                  <Text style={styles.modalTagText}>Informasi</Text>
                </View>
                <View style={styles.modalMetaRow}>
                  <Ionicons name="time-outline" size={13} color="#999" />
                  <Text style={styles.modalMetaText}>{item.created_at_human}</Text>
                </View>
              </View>

              <Text style={styles.modalTitle}>{item.judul}</Text>

              <View style={styles.modalAuthorRow}>
                <Ionicons name="person-circle-outline" size={16} color={COLORS.primary} />
                <Text style={styles.modalAuthor}>{item.created_by}</Text>
              </View>

              <View style={styles.modalDivider} />

              <Text style={styles.modalContent}>{stripHtml(item.isi)}</Text>

              <View style={{ height: 20 }} />
            </View>
          </ScrollView>

          {/* Tombol tutup */}
          <TouchableOpacity style={styles.modalCloseBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.modalCloseText}>Tutup</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalBackdropTouch: { flex: 1 },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "85%",
    overflow: "hidden",
    paddingBottom: 16,
  },
  modalHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#ddd",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
    zIndex: 2,
  },
  modalImage: {
    width: "100%",
    backgroundColor: "#eee",
  },
  modalImagePlaceholder: {
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  modalBody: { paddingHorizontal: 22, paddingTop: 18 },
  modalTagRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTag: {
    backgroundColor: COLORS.primary + "15",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  modalTagText: { fontSize: 11, fontWeight: "bold", color: COLORS.primary },
  modalMetaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  modalMetaText: { fontSize: 12, color: "#999" },
  modalTitle: {
    fontSize: 21,
    fontWeight: "bold",
    color: COLORS.text,
    lineHeight: 28,
    marginBottom: 10,
  },
  modalAuthorRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  modalAuthor: { fontSize: 13, color: COLORS.textSecondary, fontWeight: "500" },
  modalDivider: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginVertical: 16,
  },
  modalContent: {
    fontSize: 15,
    color: "#444",
    lineHeight: 24,
  },
  modalCloseBtn: {
    marginHorizontal: 22,
    marginTop: 12,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCloseText: { color: "#fff", fontSize: 15, fontWeight: "bold" },
});
