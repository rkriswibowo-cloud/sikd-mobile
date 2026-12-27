import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Card } from '../../../core/components/Card';
import { PaginationBar } from '../../../core/components/PaginationBar';
import { useConfirm } from '../../../core/confirmStore';
import { colors, radius, spacing } from '../../../core/theme';
import { useToast } from '../../../core/toastStore';
import { useResponsive } from '../../../core/useResponsive';
import { useManajemenRapat } from '../store';
import type { MeetingPhoto } from '../types';

export function FotoRapatTab() {
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop } = useResponsive();
  const { invitations, photos, addPhoto, deletePhoto } = useManajemenRapat();

  const [selectedMeetingId, setSelectedMeetingId] = useState(
    invitations[0]?.id ?? ''
  );
  const [caption, setCaption] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<MeetingPhoto | null>(null);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>(
    {}
  );

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const filteredPhotos = photos.filter((p) => p.meetingId === selectedMeetingId);

  useEffect(() => {
    setPage(1);
  }, [selectedMeetingId]);

  const totalPages = Math.max(1, Math.ceil(filteredPhotos.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedPhotos = filteredPhotos.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const isLocalOnlyUri = (uri: string) =>
    uri.startsWith('file://') ||
    uri.startsWith('content://') ||
    uri.startsWith('blob:');

  const compressWebImage = (uri: string): Promise<string> =>
    new Promise((resolve) => {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        resolve(uri);
        return;
      }
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(uri);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.68));
      };
      img.onerror = () => resolve(uri);
      img.src = uri;
    });

  const handlePickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Izin Diperlukan',
        'Aktifkan izin akses galeri untuk mengunggah foto rapat.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.35,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      let dataUri = asset.base64
        ? `data:${mime};base64,${asset.base64}`
        : asset.uri;

      if (Platform.OS === 'web') {
        dataUri = await compressWebImage(dataUri);
      }

      if (dataUri.length > 950000) {
        showToast(
          'Ukuran foto terlalu besar untuk disinkronkan. Pilih foto yang lebih kecil.',
          'error'
        );
        return;
      }

      addPhoto(
        selectedMeetingId,
        dataUri,
        caption.trim() || 'Dokumentasi rapat dekanat'
      );
      setCaption('');
      showToast('Foto rapat berhasil diunggah dan disinkronkan.', 'success');
    }
  };

  const confirmDeletePhoto = (photo: MeetingPhoto) => {
    confirm({
      title: 'Hapus Foto Rapat?',
      message: `Dokumentasi "${photo.caption}" akan dihapus permanen dari database.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: () => {
        deletePhoto(photo.id);
        if (previewPhoto?.id === photo.id) {
          setPreviewPhoto(null);
        }
        showToast('Foto rapat berhasil dihapus.', 'info');
      },
    });
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionLabel}>Pilih Rapat</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.meetingPills}
        >
          {invitations.map((inv) => {
            const active = inv.id === selectedMeetingId;
            return (
              <TouchableOpacity
                key={inv.id}
                onPress={() => setSelectedMeetingId(inv.id)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text
                  style={[styles.pillText, active && styles.pillTextActive]}
                  numberOfLines={1}
                >
                  {inv.judul}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Card style={styles.uploadCard}>
          <Text style={styles.cardTitle}>Unggah Dokumentasi Foto</Text>
          <TextInput
            placeholder="Keterangan foto (opsional)"
            placeholderTextColor={colors.textMuted}
            value={caption}
            onChangeText={setCaption}
            style={styles.input}
          />
          <View style={styles.uploadActions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handlePickFromGallery}
            >
              <Ionicons name="images-outline" size={18} color="#fff" />
              <Text style={styles.primaryBtnText}>Pilih dari Galeri</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {filteredPhotos.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="image-outline" size={36} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>Belum ada foto dokumentasi</Text>
            <Text style={styles.emptySubtitle}>
              Tambahkan foto kegiatan rapat menggunakan tombol di atas.
            </Text>
          </Card>
        ) : (
          <View
            style={
              isWebDesktop
                ? { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }
                : { gap: spacing.md }
            }
          >
            {paginatedPhotos.map((photo) => (
              <Card
                key={photo.id}
                style={
                  isWebDesktop
                    ? { ...styles.photoCard, width: '48.8%' }
                    : styles.photoCard
                }
              >
                {brokenPhotoIds[photo.id] ||
                (Platform.OS === 'web' && isLocalOnlyUri(photo.uri)) ? (
                  <View style={styles.brokenPhotoBox}>
                    <Ionicons
                      name="cloud-offline-outline"
                      size={32}
                      color={colors.warning}
                    />
                    <Text style={styles.brokenPhotoTitle}>
                      Foto Perlu Diunggah Ulang
                    </Text>
                    <Text style={styles.brokenPhotoSub}>
                      Foto lama ini tersimpan sebagai path lokal perangkat. Hapus
                      lalu unggah ulang agar tampil di Web & APK.
                    </Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => setPreviewPhoto(photo)}
                  >
                    <Image
                      source={{ uri: photo.uri }}
                      style={styles.photoImage}
                      resizeMode="cover"
                      onError={() =>
                        setBrokenPhotoIds((prev) => ({
                          ...prev,
                          [photo.id]: true,
                        }))
                      }
                    />
                    <View style={styles.photoBadge}>
                      <Ionicons name="expand-outline" size={13} color="#fff" />
                      <Text style={styles.photoBadgeText}>Ketuk perbesar</Text>
                    </View>
                  </TouchableOpacity>
                )}
                <View style={styles.photoMetaRow}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.photoCaption}>{photo.caption}</Text>
                    <Text style={styles.photoSub}>
                      Oleh {photo.uploadedBy} • {photo.uploadedAt}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => confirmDeletePhoto(photo)}
                    accessibilityLabel="Hapus Foto"
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={colors.danger}
                    />
                    <Text style={styles.deleteBtnText}>Hapus</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}
        {filteredPhotos.length > 0 ? (
          <PaginationBar
            currentPage={safePage}
            totalItems={filteredPhotos.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        ) : null}
      </ScrollView>

      <Modal visible={Boolean(previewPhoto)} transparent animationType="fade">
        <View style={styles.previewBackdrop}>
          <TouchableOpacity
            style={styles.previewClose}
            onPress={() => setPreviewPhoto(null)}
          >
            <Ionicons name="close" size={26} color="#fff" />
          </TouchableOpacity>
          {previewPhoto ? (
            <View style={styles.previewBody}>
              <Image
                source={{ uri: previewPhoto.uri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
              <Text style={styles.previewCaption}>{previewPhoto.caption}</Text>
              <Text style={styles.previewSub}>
                {previewPhoto.uploadedBy} • {previewPhoto.uploadedAt}
              </Text>
              <TouchableOpacity
                style={styles.previewDeleteBtn}
                onPress={() => confirmDeletePhoto(previewPhoto)}
              >
                <Ionicons name="trash-outline" size={16} color="#fff" />
                <Text style={styles.previewDeleteText}>Hapus Foto Ini</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 32 },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  meetingPills: { gap: spacing.xs },
  pill: {
    maxWidth: 220,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  pillTextActive: { color: '#fff' },
  uploadCard: { gap: spacing.sm },
  cardTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: colors.background,
  },
  uploadActions: { flexDirection: 'row', gap: spacing.sm },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  outlineBtnText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xl, gap: 6 },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  emptySubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  photoCard: { padding: 0, overflow: 'hidden' },
  photoImage: { width: '100%', height: 200, backgroundColor: colors.border },
  brokenPhotoBox: {
    width: '100%',
    height: 200,
    backgroundColor: colors.warningBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: 6,
  },
  brokenPhotoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.warning,
    textAlign: 'center',
  },
  brokenPhotoSub: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  photoBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  photoBadgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  photoMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.md,
  },
  photoCaption: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
  photoSub: { fontSize: 12, color: colors.textMuted },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.dangerBg,
  },
  deleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  previewClose: {
    position: 'absolute',
    top: 48,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  previewBody: { alignItems: 'center', gap: spacing.sm },
  previewImage: { width: '100%', height: 360 },
  previewCaption: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  previewSub: { color: '#94A3B8', fontSize: 12 },
  previewDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.sm,
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  previewDeleteText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
