import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { WebView } from 'react-native-webview';
import { useAuth } from '../../../core/authStore';
import { colors, radius, spacing } from '../../../core/theme';
import { useToast } from '../../../core/toastStore';
import { useMasterData } from '../../master-data/store';
import type {
  AttendanceRecord,
  MeetingInvitation,
  MeetingMinutes,
  MeetingPhoto,
} from '../types';
import { buildBeritaAcaraHtml } from '../utils/beritaAcaraHtml';
import { buildBeritaAcaraPdf } from '../utils/beritaAcaraPdf';

interface BeritaAcaraModalProps {
  visible: boolean;
  onClose: () => void;
  invitation: MeetingInvitation | null;
  minutes?: MeetingMinutes;
  attendance: AttendanceRecord[];
  photos: MeetingPhoto[];
}

function safeFileName(title: string): string {
  return (title || 'rapat')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

export function BeritaAcaraModal({
  visible,
  onClose,
  invitation,
  minutes,
  attendance,
  photos,
}: BeritaAcaraModalProps) {
  const { user } = useAuth();
  const { dosenList } = useMasterData();
  const { showToast } = useToast();
  const [exporting, setExporting] = useState(false);

  const dekanDosen = useMemo(
    () =>
      dosenList.find((d) => d.jabatan.trim().toLowerCase().includes('dekan')),
    [dosenList]
  );

  const dekanName =
    dekanDosen?.nama ||
    user?.displayName ||
    'Dekan Fakultas Teknologi dan Bisnis';

  const pdfData = useMemo(() => {
    if (!invitation) return null;
    return {
      invitation,
      minutes,
      attendance,
      photos,
      dekanName,
      dekanSubtitle: 'Dekan Fakultas Teknologi dan Bisnis',
    };
  }, [invitation, minutes, attendance, photos, dekanName]);

  const previewHtml = useMemo(() => {
    if (!pdfData) return '';
    return buildBeritaAcaraHtml(pdfData);
  }, [pdfData]);

  const handleDownloadWebPdf = () => {
    if (Platform.OS !== 'web' || !pdfData || !invitation) return;
    setExporting(true);
    try {
      const doc = buildBeritaAcaraPdf(pdfData);
      const fileName = `Berita_Acara_${safeFileName(invitation.judul)}.pdf`;
      doc.save(fileName);
      showToast(`PDF A4 Landscape berhasil diunduh: ${fileName}`, 'success');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat file PDF.';
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleOpenWebPdfPreview = () => {
    if (Platform.OS !== 'web' || !pdfData) return;
    setExporting(true);
    try {
      const doc = buildBeritaAcaraPdf(pdfData);
      const blob = doc.output('blob');
      const blobUrl = URL.createObjectURL(blob);
      const win = window.open(blobUrl, '_blank');
      if (!win) {
        showToast('Izinkan popup browser untuk membuka tab PDF.', 'info');
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuka preview PDF.';
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleShareNativePdf = async () => {
    if (!pdfData || !invitation) return;
    setExporting(true);
    try {
      const doc = buildBeritaAcaraPdf(pdfData);
      const dataUri = doc.output('datauristring');
      const base64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;

      const fileName = `Berita_Acara_${safeFileName(invitation.judul)}.pdf`;
      const path = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(path, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        showToast('Fitur berbagi PDF tidak tersedia di perangkat ini.', 'error');
        return;
      }
      await Sharing.shareAsync(path, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: `Simpan / Bagikan ${fileName}`,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat file PDF Berita Acara.';
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  if (!invitation) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        {/* Header Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            accessibilityLabel="Tutup"
          >
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Berita Acara Rapat (PDF A4 Landscape)
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {invitation.judul}
            </Text>
          </View>
        </View>

        {/* Action Bar */}
        <View style={styles.actionBar}>
          {Platform.OS === 'web' ? (
            <>
              <TouchableOpacity
                style={styles.primaryActionBtn}
                onPress={handleDownloadWebPdf}
                disabled={exporting}
              >
                {exporting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="download-outline" size={17} color="#FFFFFF" />
                )}
                <Text style={styles.primaryActionText}>
                  Unduh PDF (A4 Landscape)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryActionBtn}
                onPress={handleOpenWebPdfPreview}
                disabled={exporting}
              >
                <Ionicons
                  name="print-outline"
                  size={17}
                  color={colors.primary}
                />
                <Text style={styles.secondaryActionText}>
                  Buka / Cetak PDF
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.primaryActionBtn, { flex: 1 }]}
              onPress={handleShareNativePdf}
              disabled={exporting}
            >
              {exporting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons
                  name="document-text-outline"
                  size={17}
                  color="#FFFFFF"
                />
              )}
              <Text style={styles.primaryActionText}>
                {exporting
                  ? 'Membuat PDF Landscape...'
                  : 'Simpan / Bagikan PDF (Landscape)'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Live Preview */}
        <View style={styles.previewWrap}>
          {Platform.OS === 'web' ? (
            <iframe
              title="Preview Berita Acara Rapat"
              srcDoc={previewHtml}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: '#e5e7eb',
              }}
            />
          ) : (
            <WebView
              originWhitelist={['*']}
              source={{ html: previewHtml }}
              style={{ flex: 1, backgroundColor: '#e5e7eb' }}
              scalesPageToFit
              startInLoadingState
              renderLoading={() => (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>
                    Memuat preview Berita Acara...
                  </Text>
                </View>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#e5e7eb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: Platform.OS === 'ios' ? 52 : spacing.md,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: 1,
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  primaryActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  previewWrap: {
    flex: 1,
  },
  loadingWrap: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#e5e7eb',
  },
  loadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
