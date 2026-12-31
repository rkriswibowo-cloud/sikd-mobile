import React, { useEffect, useMemo, useState } from 'react';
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

function buildPdfJsViewerHtml(base64Pdf: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
<title>${title}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #1e293b;
    font-family: system-ui, -apple-system, sans-serif;
    padding: 12px 8px 28px 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }
  .status {
    color: #e2e8f0;
    font-size: 13px;
    padding: 16px;
    text-align: center;
  }
  .page-wrap {
    width: 100%;
    max-width: 960px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
  .page-label {
    color: #cbd5e1;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.4px;
  }
  canvas {
    width: 100% !important;
    height: auto !important;
    background: #ffffff;
    border-radius: 6px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.35);
    display: block;
  }
</style>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="status" class="status">Memuat preview PDF A4 Landscape...</div>
  <div id="pages" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:14px;"></div>
  <script>
    (async function() {
      var statusEl = document.getElementById('status');
      var pagesEl = document.getElementById('pages');
      try {
        var b64 = "${base64Pdf}";
        var raw = atob(b64);
        var bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) {
          bytes[i] = raw.charCodeAt(i);
        }
        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        var pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        statusEl.textContent = "Preview PDF Asli • A4 Landscape • " + pdf.numPages + " Halaman";
        for (var p = 1; p <= pdf.numPages; p++) {
          var page = await pdf.getPage(p);
          var viewport = page.getViewport({ scale: 1.8 });
          var wrap = document.createElement('div');
          wrap.className = 'page-wrap';
          var label = document.createElement('div');
          label.className = 'page-label';
          label.textContent = 'Halaman ' + p + ' / ' + pdf.numPages + ' (A4 Landscape)';
          var canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          var ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport: viewport }).promise;
          wrap.appendChild(label);
          wrap.appendChild(canvas);
          pagesEl.appendChild(wrap);
        }
      } catch (err) {
        statusEl.textContent = "Gagal memuat preview PDF. Coba beralih ke Mode Tampilan.";
      }
    })();
  </script>
</body>
</html>`;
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
  const [viewMode, setViewMode] = useState<'pdf' | 'html'>('pdf');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string>('');
  const [pageCount, setPageCount] = useState<number>(0);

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

  // Build exact PDF preview whenever modal opens or data changes
  useEffect(() => {
    if (!visible || !pdfData) {
      setPdfBase64('');
      setPageCount(0);
      setPdfBlobUrl((prev) => {
        if (prev && Platform.OS === 'web') {
          URL.revokeObjectURL(prev);
        }
        return null;
      });
      return;
    }

    try {
      const doc = buildBeritaAcaraPdf(pdfData);
      setPageCount(doc.getNumberOfPages());

      if (Platform.OS === 'web') {
        const blob = doc.output('blob');
        const nextUrl = URL.createObjectURL(blob);
        setPdfBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
      } else {
        const dataUri = doc.output('datauristring');
        const b64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
        setPdfBase64(b64);
      }
    } catch {
      setPdfBase64('');
      setPageCount(0);
    }

    return () => {
      if (Platform.OS === 'web') {
        setPdfBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      }
    };
  }, [visible, pdfData]);

  const mobilePdfViewerHtml = useMemo(() => {
    if (Platform.OS === 'web' || !pdfBase64 || !invitation) return '';
    return buildPdfJsViewerHtml(pdfBase64, invitation.judul);
  }, [pdfBase64, invitation]);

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
      let b64 = pdfBase64;
      if (!b64) {
        const doc = buildBeritaAcaraPdf(pdfData);
        const dataUri = doc.output('datauristring');
        b64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;
      }

      const fileName = `Berita_Acara_${safeFileName(invitation.judul)}.pdf`;
      const path = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(path, b64, {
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
              Preview Berita Acara Rapat
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {invitation.judul}
              {pageCount > 0 ? ` • A4 Landscape (${pageCount} hal.)` : ''}
            </Text>
          </View>
        </View>

        {/* View Mode Switcher */}
        <View style={styles.modeBar}>
          <TouchableOpacity
            style={[
              styles.modeTab,
              viewMode === 'pdf' && styles.modeTabActive,
            ]}
            onPress={() => setViewMode('pdf')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="document-text-outline"
              size={15}
              color={viewMode === 'pdf' ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.modeTabText,
                viewMode === 'pdf' && styles.modeTabTextActive,
              ]}
            >
              Preview PDF Asli
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.modeTab,
              viewMode === 'html' && styles.modeTabActive,
            ]}
            onPress={() => setViewMode('html')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="eye-outline"
              size={15}
              color={viewMode === 'html' ? '#FFFFFF' : colors.textSecondary}
            />
            <Text
              style={[
                styles.modeTabText,
                viewMode === 'html' && styles.modeTabTextActive,
              ]}
            >
              Mode Tampilan
            </Text>
          </TouchableOpacity>
        </View>

        {/* Live Preview */}
        <View style={styles.previewWrap}>
          {Platform.OS === 'web' ? (
            viewMode === 'pdf' && pdfBlobUrl ? (
              <iframe
                title="Preview PDF Berita Acara Rapat"
                src={pdfBlobUrl}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  backgroundColor: '#1e293b',
                }}
              />
            ) : (
              <iframe
                title="Preview Tampilan Berita Acara Rapat"
                srcDoc={previewHtml}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  backgroundColor: '#e5e7eb',
                }}
              />
            )
          ) : viewMode === 'pdf' && mobilePdfViewerHtml ? (
            <WebView
              key={`pdf-${pageCount}-${pdfBase64.length}`}
              originWhitelist={['*']}
              source={{ html: mobilePdfViewerHtml }}
              style={{ flex: 1, backgroundColor: '#1e293b' }}
              javaScriptEnabled
              domStorageEnabled
              startInLoadingState
              renderLoading={() => (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                  <Text style={[styles.loadingText, { color: '#e2e8f0' }]}>
                    Merender preview PDF A4 Landscape...
                  </Text>
                </View>
              )}
            />
          ) : (
            <WebView
              originWhitelist={['*']}
              source={{ html: previewHtml }}
              style={{ flex: 1, backgroundColor: '#e5e7eb' }}
              scalesPageToFit
              startInLoadingState
              renderLoading={() => (
                <View style={[styles.loadingWrap, { backgroundColor: '#e5e7eb' }]}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>
                    Memuat preview Berita Acara...
                  </Text>
                </View>
              )}
            />
          )}
        </View>

        {/* Bottom Action Bar (Save / Print after previewing) */}
        <View style={styles.actionBar}>
          {Platform.OS === 'web' ? (
            <>
              <TouchableOpacity
                style={[styles.primaryActionBtn, { flex: 1 }]}
                onPress={handleDownloadWebPdf}
                disabled={exporting}
              >
                {exporting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="download-outline" size={17} color="#FFFFFF" />
                )}
                <Text style={styles.primaryActionText}>
                  Simpan / Unduh PDF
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
                <Text style={styles.secondaryActionText}>Cetak PDF</Text>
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
                  name="share-outline"
                  size={17}
                  color="#FFFFFF"
                />
              )}
              <Text style={styles.primaryActionText}>
                {exporting
                  ? 'Menyiapkan PDF...'
                  : 'Simpan / Bagikan PDF (Landscape)'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1e293b',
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
  modeBar: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeTabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  modeTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  previewWrap: {
    flex: 1,
  },
  actionBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingBottom: Platform.OS === 'ios' ? 28 : spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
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
    paddingVertical: 11,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  loadingWrap: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: '#1e293b',
  },
  loadingText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
