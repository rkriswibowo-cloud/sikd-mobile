import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { File } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import type { InvitationAttachment } from '../../modules/manajemen-rapat/types';
import { colors, radius, spacing } from '../theme';
import { useToast } from '../toastStore';

interface AttachmentPreviewModalProps {
  attachment: InvitationAttachment | null;
  onClose: () => void;
}

function getFileExtension(label: string, mimeType?: string): string {
  const match = label.match(/\.([a-zA-Z0-9]+)$/);
  if (match) return match[1].toLowerCase();
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'application/msword') return 'doc';
  if (
    mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (mimeType?.startsWith('image/')) {
    return mimeType.split('/')[1]?.split('+')[0] || 'png';
  }
  return 'bin';
}

function sanitizeFileName(name: string, ext: string): string {
  const cleaned = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (/\.[a-zA-Z0-9]+$/.test(cleaned)) {
    return cleaned;
  }
  return `${cleaned || 'lampiran'}.${ext}`;
}

function buildPdfHtml(base64Data: string): string {
  const safeB64 = base64Data.replace(/[\r\n\s]/g, '');
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=4.0, user-scalable=yes" />
  <style>
    body { margin: 0; padding: 12px; background: #F4F6FA; font-family: sans-serif; }
    #status { text-align: center; color: #0D2149; font-size: 13px; padding: 16px 0; }
    canvas { display: block; width: 100%; height: auto; margin: 0 auto 12px auto; background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
  </style>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head>
<body>
  <div id="status">Memuat dokumen PDF...</div>
  <div id="pages"></div>
  <script>
    (async function() {
      try {
        var raw = atob("${safeB64}");
        var bytes = new Uint8Array(raw.length);
        for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
        pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        var pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        document.getElementById("status").style.display = "none";
        var container = document.getElementById("pages");
        for (var p = 1; p <= pdf.numPages; p++) {
          var page = await pdf.getPage(p);
          var viewport = page.getViewport({ scale: 1.8 });
          var canvas = document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          container.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport: viewport }).promise;
        }
      } catch (e) {
        document.getElementById("status").innerText = "Gagal merender PDF di preview. Gunakan tombol Buka di Aplikasi Lain.";
      }
    })();
  </script>
</body>
</html>`;
}

export function AttachmentPreviewModal({
  attachment,
  onClose,
}: AttachmentPreviewModalProps) {
  const { showToast } = useToast();
  const [opening, setOpening] = useState(false);

  const meta = useMemo(() => {
    if (!attachment) {
      return {
        isImage: false,
        isPdf: false,
        isLocalOnly: false,
        isDataUri: false,
        ext: 'bin',
      };
    }
    const { label, uriOrUrl, mimeType } = attachment;
    const isDataUri = uriOrUrl.startsWith('data:');
    const isImage = Boolean(
      mimeType?.startsWith('image/') ||
        uriOrUrl.startsWith('data:image/') ||
        /\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(label) ||
        /\.(png|jpe?g|gif|webp|bmp)(\?|$)/i.test(uriOrUrl)
    );
    const isPdf = Boolean(
      mimeType === 'application/pdf' ||
        uriOrUrl.startsWith('data:application/pdf') ||
        /\.pdf(\?|$)/i.test(label) ||
        /\.pdf(\?|$)/i.test(uriOrUrl)
    );
    const isLocalOnly =
      uriOrUrl.startsWith('file://') ||
      uriOrUrl.startsWith('content://') ||
      uriOrUrl.startsWith('blob:');
    const ext = getFileExtension(label, mimeType);
    return { isImage, isPdf, isLocalOnly, isDataUri, ext };
  }, [attachment]);

  if (!attachment) return null;

  const handleWebDownload = () => {
    if (Platform.OS !== 'web') return;
    try {
      const doc = (globalThis as unknown as { document?: Document }).document;
      if (!doc) {
        Linking.openURL(attachment.uriOrUrl);
        return;
      }
      const link = doc.createElement('a');
      link.href = attachment.uriOrUrl;
      link.download = sanitizeFileName(attachment.label, meta.ext);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      doc.body.appendChild(link);
      link.click();
      doc.body.removeChild(link);
      showToast('Mengunduh lampiran...', 'info');
    } catch {
      Linking.openURL(attachment.uriOrUrl).catch(() => {
        showToast('Gagal mengunduh file di browser.', 'error');
      });
    }
  };

  const handleOpenMobileFile = async () => {
    setOpening(true);
    try {
      if (attachment.source === 'drive' || /^https?:\/\//i.test(attachment.uriOrUrl)) {
        await Linking.openURL(attachment.uriOrUrl);
        return;
      }

      if (
        attachment.uriOrUrl.startsWith('blob:') ||
        attachment.uriOrUrl.startsWith('content:')
      ) {
        showToast(
          'File lama tidak dapat dibuka di perangkat ini. Silakan edit undangan dan unggah ulang softfile.',
          'error'
        );
        return;
      }

      let targetUri = attachment.uriOrUrl;

      if (attachment.uriOrUrl.startsWith('data:')) {
        const commaIndex = attachment.uriOrUrl.indexOf(',');
        if (commaIndex === -1) {
          throw new Error('Format data file tidak valid');
        }
        const base64Data = attachment.uriOrUrl.slice(commaIndex + 1);
        const safeName = sanitizeFileName(attachment.label, meta.ext);
        const cacheDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
        if (!cacheDir) {
          throw new Error('Direktori cache tidak tersedia');
        }
        const normalizedDir = cacheDir.endsWith('/') ? cacheDir : `${cacheDir}/`;
        targetUri = `${normalizedDir}${Date.now()}_${safeName}`;
        await FileSystem.writeAsStringAsync(targetUri, base64Data, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }

      const info = await FileSystem.getInfoAsync(targetUri);
      if (!info.exists) {
        showToast(
          'File lokal sudah tidak tersedia di perangkat. Silakan edit undangan dan unggah ulang softfile.',
          'error'
        );
        return;
      }

      const mime =
        attachment.mimeType || (meta.isPdf ? 'application/pdf' : undefined);

      if (Platform.OS === 'android') {
        try {
          const contentUri = await FileSystem.getContentUriAsync(targetUri);
          await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
            data: contentUri,
            flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
            type: mime || '*/*',
          });
          return;
        } catch {
          // Fallback to File.preview / Sharing below
        }
      }

      try {
        const localFile = new File(targetUri);
        const canNativePreview = await localFile.canPreview(
          mime ? { mimeType: mime } : undefined
        );
        if (canNativePreview) {
          await localFile.preview({
            mimeType: mime,
            title: attachment.label,
          });
          return;
        }
      } catch {
        // Fallback to Sharing.shareAsync below
      }

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        try {
          await Sharing.shareAsync(targetUri, {
            mimeType: mime,
            dialogTitle: attachment.label,
          });
          return;
        } catch {
          // Fallback to Linking below
        }
      }

      await Linking.openURL(targetUri);
    } catch {
      showToast(
        'Tidak dapat membuka file ini di aplikasi eksternal. Pastikan file sudah diunggah ulang.',
        'error'
      );
    } finally {
      setOpening(false);
    }
  };

  const renderBody = () => {
    if (attachment.source === 'drive') {
      return (
        <View style={styles.infoBox}>
          <View style={styles.iconCircle}>
            <Ionicons name="logo-google" size={32} color={colors.primary} />
          </View>
          <Text style={styles.fileTitle}>{attachment.label}</Text>
          <Text style={styles.fileSubtitle} numberOfLines={3}>
            {attachment.uriOrUrl}
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              Linking.openURL(attachment.uriOrUrl).catch(() =>
                showToast('Gagal membuka tautan Google Drive.', 'error')
              )
            }
          >
            <Ionicons name="open-outline" size={18} color="#fff" />
            <Text style={styles.primaryBtnText}>Buka di Google Drive</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (
      (Platform.OS === 'web' && meta.isLocalOnly) ||
      (Platform.OS !== 'web' && attachment.uriOrUrl.startsWith('blob:'))
    ) {
      return (
        <View style={styles.infoBox}>
          <View style={[styles.iconCircle, { backgroundColor: colors.warningBg }]}>
            <Ionicons name="alert-circle-outline" size={34} color={colors.warning} />
          </View>
          <Text style={styles.fileTitle}>{attachment.label}</Text>
          <Text style={styles.warningText}>
            File ini sebelumnya diunggah dari perangkat lain menggunakan path lokal
            perangkat ({attachment.uriOrUrl.split(':')[0]}://). Silakan edit undangan
            dan unggah ulang softfile agar dapat dibuka langsung di Web maupun Mobile.
          </Text>
        </View>
      );
    }

    if (meta.isImage) {
      return (
        <View style={styles.imagePreviewWrap}>
          <Image
            source={{ uri: attachment.uriOrUrl }}
            style={styles.previewImage}
            resizeMode="contain"
          />
          <View style={styles.actionRow}>
            {Platform.OS === 'web' ? (
              <TouchableOpacity style={styles.primaryBtn} onPress={handleWebDownload}>
                <Ionicons name="download-outline" size={18} color="#fff" />
                <Text style={styles.primaryBtnText}>Unduh Gambar</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleOpenMobileFile}
                disabled={opening}
              >
                {opening ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="share-outline" size={18} color="#fff" />
                )}
                <Text style={styles.primaryBtnText}>
                  {opening ? 'Menyiapkan...' : 'Buka / Bagikan Gambar'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      );
    }

    if (Platform.OS === 'web' && meta.isPdf) {
      return (
        <View style={styles.pdfWebWrap}>
          <View style={styles.iframeBox}>
            {React.createElement('iframe', {
              src: attachment.uriOrUrl,
              title: attachment.label,
              style: {
                width: '100%',
                height: '100%',
                border: 'none',
                borderRadius: 12,
                backgroundColor: '#FFFFFF',
              },
            })}
          </View>
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleWebDownload}>
              <Ionicons name="download-outline" size={18} color="#fff" />
              <Text style={styles.primaryBtnText}>Unduh PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (Platform.OS !== 'web' && meta.isPdf && meta.isDataUri) {
      const commaIndex = attachment.uriOrUrl.indexOf(',');
      const base64Data =
        commaIndex !== -1 ? attachment.uriOrUrl.slice(commaIndex + 1) : '';
      const { WebView } = require('react-native-webview') as {
        WebView: React.ComponentType<any>;
      };
      return (
        <View style={styles.pdfWebWrap}>
          <View style={styles.iframeBox}>
            <WebView
              originWhitelist={['*']}
              source={{ html: buildPdfHtml(base64Data) }}
              style={{ flex: 1, backgroundColor: '#F4F6FA' }}
              javaScriptEnabled
              domStorageEnabled
              scalesPageToFit
            />
          </View>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={handleOpenMobileFile}
              disabled={opening}
            >
              {opening ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="open-outline" size={18} color="#fff" />
              )}
              <Text style={styles.primaryBtnText}>
                {opening ? 'Membuka...' : 'Buka di Aplikasi Lain'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.infoBox}>
        <View style={styles.iconCircle}>
          <Ionicons
            name={meta.isPdf ? 'document-text-outline' : 'document-attach-outline'}
            size={34}
            color={colors.primary}
          />
        </View>
        <Text style={styles.fileTitle}>{attachment.label}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {meta.ext.toUpperCase()} {meta.isDataUri ? '• Tersinkron' : ''}
          </Text>
        </View>
        <Text style={styles.fileSubtitle}>
          {Platform.OS === 'web'
            ? 'Klik tombol di bawah untuk mengunduh dan membuka dokumen ini.'
            : 'Klik tombol di bawah untuk membuka dokumen menggunakan aplikasi pembaca PDF / Dokumen di HP Anda.'}
        </Text>
        {Platform.OS === 'web' ? (
          <TouchableOpacity style={styles.primaryBtn} onPress={handleWebDownload}>
            <Ionicons name="download-outline" size={18} color="#fff" />
            <Text style={styles.primaryBtnText}>Unduh Dokumen</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleOpenMobileFile}
            disabled={opening}
          >
            {opening ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="open-outline" size={18} color="#fff" />
            )}
            <Text style={styles.primaryBtnText}>
              {opening ? 'Menyiapkan File...' : 'Buka / Preview Dokumen'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={Boolean(attachment)}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            meta.isPdf && !meta.isLocalOnly && (Platform.OS === 'web' || meta.isDataUri)
              ? styles.cardLargeWeb
              : null,
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTitleWrap}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.headerTitle} numberOfLines={1}>
                Preview Lampiran
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {renderBody()}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 22, 51, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
    maxHeight: '90%',
  },
  cardLargeWeb: {
    maxWidth: 860,
    height: '86%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    paddingRight: spacing.sm,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  infoBox: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  fileTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  fileSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  warningText: {
    fontSize: 13,
    color: colors.warning,
    textAlign: 'center',
    lineHeight: 19,
    backgroundColor: colors.warningBg,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  badge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  imagePreviewWrap: {
    gap: spacing.md,
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: 360,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  pdfWebWrap: {
    flex: 1,
    gap: spacing.md,
    minHeight: 420,
  },
  iframeBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    borderRadius: radius.sm,
    marginTop: spacing.xs,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
