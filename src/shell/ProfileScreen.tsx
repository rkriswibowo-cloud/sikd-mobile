import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useAuth } from '../core/authStore';
import { useConfirm } from '../core/confirmStore';
import { KeyboardModalWrapper } from '../core/components/KeyboardModalWrapper';
import { db, isFirebaseConfigured } from '../core/firebase';
import { colors, radius, spacing } from '../core/theme';
import { useToast } from '../core/toastStore';
import { useAppUpdate } from '../core/updateStore';
import { useVisiMisi } from '../core/visiMisiStore';
import { useManajemenRapat } from '../modules/manajemen-rapat/store';
import { useProgramKerja } from '../modules/program-kerja/store';

interface ProfileScreenProps {
  activeModulesCount: number;
}

interface DeanProfile {
  nama: string;
  jabatan: string;
  fakultas: string;
  nip: string;
  periode: string;
  pengabdianTahun: string;
  email: string;
  tentang: string;
  pendidikan: string;
  pengalaman: string;
  photoUri?: string;
}

const defaultProfile: DeanProfile = {
  nama: 'Prof. Dr. Ahmad Fauzi, M.Si.',
  jabatan: 'Dekan Fakultas',
  fakultas: 'Fakultas Sains & Teknologi',
  nip: 'NIP. 19750412 200212 1 002',
  periode: '2024–2028',
  pengabdianTahun: '15 Thn',
  email: 'dekan@fakultas.ac.id',
  tentang:
    'Memimpin tata kelola akademik, riset, dan pengembangan sumber daya fakultas secara transparan, kolaboratif, dan berbasis kinerja terukur.',
  pendidikan:
    'S3 Ilmu Manajemen Pendidikan • S2 Sains Terapan • S1 Pendidikan MIPA',
  pengalaman:
    'Dekan Fakultas (2024–sekarang) • Wakil Dekan I Bidang Akademik (2020–2024) • Ketua Program Studi (2016–2020)',
};

type ProfileSectionTab = 'tentang' | 'visi-misi' | 'pendidikan' | 'sistem';

function getInitials(name: string): string {
  const clean = name.replace(/^(Prof\.|Dr\.|Drs\.|Ir\.|H\.|Hj\.)\s*/gi, '');
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length === 0) return 'AF';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ProfileScreen({ activeModulesCount }: ProfileScreenProps) {
  const {
    user,
    logout,
    biometricEnabled,
    hasSessionPassword,
    enableBiometric,
    disableBiometric,
  } = useAuth();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isChecking, checkForUpdates } = useAppUpdate();
  const { visiMisi, updateVisiMisi } = useVisiMisi();
  const { invitations } = useManajemenRapat();
  const { items: programKerjaItems } = useProgramKerja();
  const totalRapat = invitations.length;
  const prokerSelesai = programKerjaItems.filter(
    (item) => item.status === 'Selesai'
  ).length;
  const [profile, setProfile] = useState<DeanProfile>(defaultProfile);
  const [imgError, setImgError] = useState(false);
  const [sectionTab, setSectionTab] = useState<ProfileSectionTab>('tentang');
  const [editVisible, setEditVisible] = useState(false);

  // Modal konfirmasi password untuk aktivasi Biometrik
  const [bioModalVisible, setBioModalVisible] = useState(false);
  const [bioPassword, setBioPassword] = useState('');
  const [bioBusy, setBioBusy] = useState(false);

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (Platform.OS === 'web') {
      showToast(
        'Pengaturan Biometrik hanya tersedia di aplikasi HP (Android/iOS).',
        'info'
      );
      return;
    }

    if (!nextValue) {
      await disableBiometric();
      showToast('Login Biometrik dinonaktifkan.', 'info');
      return;
    }

    if (!hasSessionPassword) {
      setBioPassword('');
      setBioModalVisible(true);
      return;
    }

    try {
      setBioBusy(true);
      await enableBiometric();
      showToast('Login Biometrik berhasil diaktifkan!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengaktifkan biometrik.',
        'error'
      );
    } finally {
      setBioBusy(false);
    }
  };

  const handleConfirmBioPassword = async () => {
    if (!bioPassword) {
      showToast('Masukkan password akun Anda terlebih dahulu.', 'error');
      return;
    }
    try {
      setBioBusy(true);
      await enableBiometric(bioPassword);
      setBioPassword('');
      setBioModalVisible(false);
      showToast('Login Biometrik berhasil diaktifkan!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Gagal mengaktifkan biometrik.',
        'error'
      );
    } finally {
      setBioBusy(false);
    }
  };

  useEffect(() => {
    setImgError(false);
  }, [profile.photoUri]);

  // Form state for editing profile
  const [draft, setDraft] = useState<DeanProfile>(defaultProfile);

  // Modal state for editing Visi & Misi Fakultas
  const [visiModalVisible, setVisiModalVisible] = useState(false);
  const [draftVisi, setDraftVisi] = useState(visiMisi.visi);
  const [draftMisiSingkat, setDraftMisiSingkat] = useState(visiMisi.misiSingkat);
  const [draftMisiLengkap, setDraftMisiLengkap] = useState(
    visiMisi.misiLengkap.join('\n')
  );
  const [draftPeriodeRenstra, setDraftPeriodeRenstra] = useState(
    visiMisi.periodeRenstra
  );

  const openEditVisiMisiModal = () => {
    setDraftVisi(visiMisi.visi);
    setDraftMisiSingkat(visiMisi.misiSingkat);
    setDraftMisiLengkap(visiMisi.misiLengkap.join('\n'));
    setDraftPeriodeRenstra(visiMisi.periodeRenstra);
    setVisiModalVisible(true);
  };

  const handleSaveVisiMisi = () => {
    if (!draftVisi.trim()) {
      Alert.alert('Validasi', 'Visi Fakultas wajib diisi.');
      return;
    }
    const parsedMisi = draftMisiLengkap
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    updateVisiMisi({
      visi: draftVisi.trim(),
      misiSingkat: draftMisiSingkat.trim() || visiMisi.misiSingkat,
      misiLengkap:
        parsedMisi.length > 0 ? parsedMisi : visiMisi.misiLengkap,
      periodeRenstra: draftPeriodeRenstra.trim() || 'Renstra 2026–2030',
    });
    setVisiModalVisible(false);
    showToast('Visi & Misi Fakultas berhasil disimpan.', 'success');
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;
    const ref = doc(db, 'sikd_profile', 'dekan');
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        setProfile({ ...defaultProfile, ...(snap.data() as Partial<DeanProfile>) });
      }
    });
    return () => unsub();
  }, []);

  const openEditModal = () => {
    setDraft(profile);
    setEditVisible(true);
  };

  const compressWebImage = (uri: string): Promise<string> =>
    new Promise((resolve) => {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        resolve(uri);
        return;
      }
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const maxSide = 320;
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
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = () => resolve(uri);
      img.src = uri;
    });

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Izin Diperlukan',
        'Aktifkan izin galeri untuk mengganti foto profil.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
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

      setDraft((prev) => ({ ...prev, photoUri: dataUri }));
    }
  };

  const handleSaveProfile = async () => {
    if (!draft.nama.trim()) {
      Alert.alert('Validasi', 'Nama Dekan wajib diisi.');
      return;
    }
    const next = { ...draft, nama: draft.nama.trim() };
    setProfile(next);
    setEditVisible(false);

    if (isFirebaseConfigured && db) {
      try {
        const cleanPayload: Record<string, unknown> = { ...next };
        if (!next.photoUri) delete cleanPayload.photoUri;
        await setDoc(doc(db, 'sikd_profile', 'dekan'), cleanPayload);
        showToast('Profil Dekan tersimpan ke Firestore.', 'success');
      } catch (err) {
        showToast(
          err instanceof Error
            ? `Gagal sinkron Firestore: ${err.message}`
            : 'Gagal menyimpan ke Firestore.',
          'error'
        );
      }
    } else {
      showToast('Profil Dekan berhasil diperbarui.', 'success');
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero Header matching right-side reference */}
        <View style={styles.heroWrap}>
          <View style={styles.heroTopActions}>
            <View style={styles.rolePill}>
              <Ionicons name="school-outline" size={14} color={colors.primary} />
              <Text style={styles.rolePillText}>{profile.jabatan}</Text>
            </View>
            <TouchableOpacity
              style={styles.iconActionBtn}
              onPress={openEditModal}
            >
              <Ionicons name="create-outline" size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.heroMainRow}>
            <View style={styles.heroInfoCol}>
              <Text style={styles.heroName}>{profile.nama}</Text>
              <Text style={styles.heroCred}>{profile.fakultas}</Text>
              <Text style={styles.heroNip}>{profile.nip}</Text>
              <View style={styles.periodeRow}>
                <Text style={styles.periodeHighlight}>{profile.periode}</Text>
                <Text style={styles.periodeSub}> / masa bakti</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.portraitWrap}
              onPress={openEditModal}
              activeOpacity={0.85}
            >
              {profile.photoUri &&
              !imgError &&
              (Platform.OS !== 'web' ||
                profile.photoUri.startsWith('http') ||
                profile.photoUri.startsWith('data:')) ? (
                <Image
                  source={{ uri: profile.photoUri }}
                  style={styles.portraitImg}
                  resizeMode="cover"
                  onError={() => setImgError(true)}
                />
              ) : (
                <View style={styles.portraitFallback}>
                  <Text style={styles.portraitInitials}>
                    {getInitials(profile.nama)}
                  </Text>
                </View>
              )}
              <View style={styles.cameraMini}>
                <Ionicons name="camera" size={12} color="#fff" />
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* 3 Metric Cards Overlapping Hero Bottom */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <View style={[styles.metricIcon, { backgroundColor: colors.primaryLight }]}>
              <Ionicons name="people" size={16} color={colors.primary} />
            </View>
            <Text style={styles.metricVal}>{totalRapat} Rapat</Text>
            <Text style={styles.metricLabel}>Total Rapat</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={[styles.metricIcon, { backgroundColor: colors.peach }]}>
              <Ionicons name="briefcase" size={16} color={colors.secondary} />
            </View>
            <Text style={styles.metricVal}>{profile.pengabdianTahun}</Text>
            <Text style={styles.metricLabel}>Pengabdian</Text>
          </View>

          <View style={styles.metricCard}>
            <View style={[styles.metricIcon, { backgroundColor: colors.successBg }]}>
              <Ionicons name="checkmark-done-circle" size={16} color={colors.success} />
            </View>
            <Text style={styles.metricVal}>{prokerSelesai} Selesai</Text>
            <Text style={styles.metricLabel}>Program Kerja</Text>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View style={styles.segBar}>
          {(
            [
              { id: 'tentang', label: 'Tentang' },
              { id: 'visi-misi', label: 'Visi & Misi' },
              { id: 'pendidikan', label: 'Pendidikan' },
              { id: 'sistem', label: 'Sistem' },
            ] as const
          ).map((t) => {
            const active = sectionTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                onPress={() => setSectionTab(t.id)}
                style={[styles.segTab, active && styles.segTabActive]}
              >
                <Text
                  style={[styles.segTabText, active && styles.segTabTextActive]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tab Body */}
        <View style={styles.bodyCard}>
          {sectionTab === 'tentang' ? (
            <>
              <Text style={styles.sectionHeading}>Deskripsi & Mandat</Text>
              <Text style={styles.bodyParagraph}>{profile.tentang}</Text>

              <View style={styles.twoColCards}>
                <View style={styles.miniInfoCard}>
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text style={styles.miniLabel}>Email Resmi</Text>
                  <Text style={styles.miniValue} numberOfLines={1}>
                    {profile.email}
                  </Text>
                </View>

                <View style={styles.miniInfoCard}>
                  <Ionicons
                    name="layers-outline"
                    size={18}
                    color={colors.secondary}
                  />
                  <Text style={styles.miniLabel}>Modul Aktif</Text>
                  <Text style={styles.miniValue}>
                    {activeModulesCount} Modul SIKD
                  </Text>
                </View>
              </View>
            </>
          ) : sectionTab === 'visi-misi' ? (
            <>
              <View style={styles.sysRow}>
                <Text style={styles.sectionHeading}>Visi & Misi Fakultas</Text>
                <TouchableOpacity onPress={openEditVisiMisiModal}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.secondary }}>
                    Ubah
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.miniLabel}>VISI ({visiMisi.periodeRenstra})</Text>
              <Text style={styles.bodyParagraph}>{visiMisi.visi}</Text>

              <Text style={[styles.miniLabel, { marginTop: 4 }]}>MISI FAKULTAS</Text>
              {visiMisi.misiLengkap.map((m, idx) => (
                <Text key={`${idx}-${m}`} style={styles.bodyParagraph}>
                  {idx + 1}. {m}
                </Text>
              ))}
            </>
          ) : sectionTab === 'pendidikan' ? (
            <>
              <Text style={styles.sectionHeading}>Riwayat Pendidikan</Text>
              <Text style={styles.bodyParagraph}>{profile.pendidikan}</Text>
              <Text style={[styles.sectionHeading, { marginTop: 8 }]}>
                Pengalaman Struktural
              </Text>
              <Text style={styles.bodyParagraph}>{profile.pengalaman}</Text>
            </>
          ) : (
            <View style={styles.sysList}>
              <Text style={styles.sectionHeading}>Informasi Sistem</Text>
              <View style={styles.sysRow}>
                <Text style={styles.sysKey}>Aplikasi</Text>
                <Text style={styles.sysVal}>SIKD Mobile v1.0.0</Text>
              </View>
              <View style={styles.sysRow}>
                <Text style={styles.sysKey}>Arsitektur</Text>
                <Text style={styles.sysVal}>
                  Modular ({activeModulesCount} aktif)
                </Text>
              </View>
              <View style={styles.sysRow}>
                <Text style={styles.sysKey}>Kanal Preview</Text>
                <Text style={styles.sysVal}>EAS Update (preview)</Text>
              </View>
              <View style={styles.sysRow}>
                <Text style={styles.sysKey}>Database</Text>
                <Text style={styles.sysVal}>
                  {isFirebaseConfigured ? 'Firebase Firestore' : 'Mode Lokal'}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Pengaturan Login Biometrik Card */}
        <View style={styles.bioCard}>
          <View style={styles.bioIconWrap}>
            <Ionicons
              name="finger-print-outline"
              size={22}
              color={colors.secondary}
            />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.bioTitle}>Login Biometrik</Text>
            <Text style={styles.bioSub}>
              {biometricEnabled
                ? 'Aktif • Masuk cepat dengan sidik jari / wajah'
                : 'Aktifkan sidik jari / Face ID untuk masuk cepat'}
            </Text>
          </View>
          <Switch
            value={biometricEnabled}
            onValueChange={handleToggleBiometric}
            disabled={bioBusy}
            trackColor={{ false: colors.border, true: colors.secondary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Pembaruan Aplikasi OTA Card */}
        <View style={styles.bioCard}>
          <View
            style={[
              styles.bioIconWrap,
              { backgroundColor: colors.primaryLight },
            ]}
          >
            <Ionicons
              name="cloud-download-outline"
              size={22}
              color={colors.primary}
            />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.bioTitle}>Pembaruan Aplikasi</Text>
            <Text style={styles.bioSub}>
              Versi 1.0.0 • Update modul tanpa compile ulang
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => checkForUpdates(true)}
            disabled={isChecking}
            activeOpacity={0.85}
            style={{
              backgroundColor: colors.primary,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: radius.sm,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {isChecking ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="refresh-outline" size={15} color="#FFFFFF" />
            )}
            <Text
              style={{
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {isChecking ? 'Cek...' : 'Cek Pembaruan'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Primary Action Pill CTA (matching bottom button in reference) */}
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={openEditModal}
          activeOpacity={0.85}
        >
          <View style={styles.ctaLeft}>
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.ctaText}>Edit Profil Dekan</Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.secondary} />
        </TouchableOpacity>

        {/* Secondary Action Pill: Edit Visi & Misi Fakultas */}
        <TouchableOpacity
          style={[
            styles.ctaButton,
            { backgroundColor: colors.peach, marginTop: spacing.sm },
          ]}
          onPress={openEditVisiMisiModal}
          activeOpacity={0.85}
        >
          <View style={styles.ctaLeft}>
            <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
            <Text style={[styles.ctaText, { color: colors.primary }]}>
              Edit Visi & Misi Fakultas
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.primary} />
        </TouchableOpacity>

        {/* Logout Button */}
        <TouchableOpacity
          style={[
            styles.ctaButton,
            { backgroundColor: colors.dangerBg, marginTop: spacing.sm },
          ]}
          onPress={() => {
            confirm({
              title: 'Keluar dari Akun?',
              message: `Anda akan keluar dari akun ${user?.email ?? 'Dekanat'} dan kembali ke halaman Login.`,
              confirmLabel: 'Ya, Keluar',
              cancelLabel: 'Batal',
              tone: 'danger',
              icon: 'log-out-outline',
              onConfirm: async () => {
                await logout();
                showToast('Berhasil keluar dari akun.', 'info');
              },
            });
          }}
          activeOpacity={0.85}
        >
          <View style={styles.ctaLeft}>
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={[styles.ctaText, { color: colors.danger }]}>
              Keluar Akun
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={18} color={colors.danger} />
        </TouchableOpacity>
      </ScrollView>

      {/* Modal Edit Profil */}
      <Modal visible={editVisible} animationType="slide" transparent>
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profil Dekan</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <TouchableOpacity
                style={styles.photoPickerBtn}
                onPress={handlePickPhoto}
              >
                <Ionicons
                  name="image-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.photoPickerText}>
                  {draft.photoUri ? 'Ganti Foto Profil' : 'Pilih Foto Profil'}
                </Text>
              </TouchableOpacity>

              <TextInput
                placeholder="Nama Lengkap & Gelar *"
                placeholderTextColor={colors.textMuted}
                value={draft.nama}
                onChangeText={(v) => setDraft((p) => ({ ...p, nama: v }))}
                style={styles.input}
              />
              <TextInput
                placeholder="Jabatan"
                placeholderTextColor={colors.textMuted}
                value={draft.jabatan}
                onChangeText={(v) => setDraft((p) => ({ ...p, jabatan: v }))}
                style={styles.input}
              />
              <TextInput
                placeholder="Nama Fakultas"
                placeholderTextColor={colors.textMuted}
                value={draft.fakultas}
                onChangeText={(v) => setDraft((p) => ({ ...p, fakultas: v }))}
                style={styles.input}
              />
              <TextInput
                placeholder="NIP / NIDN"
                placeholderTextColor={colors.textMuted}
                value={draft.nip}
                onChangeText={(v) => setDraft((p) => ({ ...p, nip: v }))}
                style={styles.input}
              />
              <View style={styles.rowInputs}>
                <TextInput
                  placeholder="Periode (2024–2028)"
                  placeholderTextColor={colors.textMuted}
                  value={draft.periode}
                  onChangeText={(v) => setDraft((p) => ({ ...p, periode: v }))}
                  style={[styles.input, { flex: 1 }]}
                />
                <TextInput
                  placeholder="Pengabdian (15 Thn)"
                  placeholderTextColor={colors.textMuted}
                  value={draft.pengabdianTahun}
                  onChangeText={(v) =>
                    setDraft((p) => ({ ...p, pengabdianTahun: v }))
                  }
                  style={[styles.input, { flex: 1 }]}
                />
              </View>
              <TextInput
                placeholder="Email Resmi"
                placeholderTextColor={colors.textMuted}
                value={draft.email}
                onChangeText={(v) => setDraft((p) => ({ ...p, email: v }))}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
              <TextInput
                placeholder="Tentang / Deskripsi Singkat"
                placeholderTextColor={colors.textMuted}
                value={draft.tentang}
                onChangeText={(v) => setDraft((p) => ({ ...p, tentang: v }))}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />
              <TextInput
                placeholder="Riwayat Pendidikan"
                placeholderTextColor={colors.textMuted}
                value={draft.pendidikan}
                onChangeText={(v) => setDraft((p) => ({ ...p, pendidikan: v }))}
                multiline
                numberOfLines={2}
                style={[styles.input, styles.textArea]}
              />
              <TextInput
                placeholder="Pengalaman Struktural"
                placeholderTextColor={colors.textMuted}
                value={draft.pengalaman}
                onChangeText={(v) => setDraft((p) => ({ ...p, pengalaman: v }))}
                multiline
                numberOfLines={2}
                style={[styles.input, styles.textArea]}
              />

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveProfile}
              >
                <Text style={styles.saveBtnText}>Simpan Profil</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Edit Visi & Misi Fakultas */}
      <Modal visible={visiModalVisible} animationType="slide" transparent>
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Visi & Misi Fakultas</Text>
              <TouchableOpacity onPress={() => setVisiModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.miniLabel}>PERIODE RENSTRA</Text>
              <TextInput
                placeholder="mis. Renstra 2026–2030"
                placeholderTextColor={colors.textMuted}
                value={draftPeriodeRenstra}
                onChangeText={setDraftPeriodeRenstra}
                style={styles.input}
              />

              <Text style={styles.miniLabel}>VISI FAKULTAS *</Text>
              <TextInput
                placeholder="Visi Fakultas"
                placeholderTextColor={colors.textMuted}
                value={draftVisi}
                onChangeText={setDraftVisi}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />

              <Text style={styles.miniLabel}>
                MISI SINGKAT (TAMPIL DI BERANDA)
              </Text>
              <TextInput
                placeholder="Ringkasan Misi Fakultas"
                placeholderTextColor={colors.textMuted}
                value={draftMisiSingkat}
                onChangeText={setDraftMisiSingkat}
                multiline
                numberOfLines={3}
                style={[styles.input, styles.textArea]}
              />

              <Text style={styles.miniLabel}>
                POIN MISI LENGKAP (1 POIN PER BARIS)
              </Text>
              <TextInput
                placeholder="Masukkan setiap poin misi di baris baru"
                placeholderTextColor={colors.textMuted}
                value={draftMisiLengkap}
                onChangeText={setDraftMisiLengkap}
                multiline
                numberOfLines={5}
                style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
              />

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveVisiMisi}
              >
                <Text style={styles.saveBtnText}>Simpan Visi & Misi</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Konfirmasi Password Aktivasi Biometrik */}
      <Modal visible={bioModalVisible} animationType="fade" transparent>
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Aktifkan Login Biometrik</Text>
              <TouchableOpacity onPress={() => setBioModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.formGap}>
              <Text style={styles.bodyParagraph}>
                Masukkan password akun{' '}
                <Text style={{ fontWeight: '700', color: colors.primary }}>
                  {user?.email}
                </Text>{' '}
                satu kali untuk menautkan dengan Sidik Jari / Face ID perangkat
                Anda.
              </Text>
              <TextInput
                placeholder="Password Akun"
                placeholderTextColor={colors.textMuted}
                value={bioPassword}
                onChangeText={setBioPassword}
                secureTextEntry
                style={styles.input}
              />
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleConfirmBioPassword}
                disabled={bioBusy}
              >
                <Text style={styles.saveBtnText}>
                  {bioBusy ? 'Memverifikasi...' : 'Verifikasi & Aktifkan'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardModalWrapper>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: 110 },
  heroWrap: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 42,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: spacing.md,
  },
  heroTopActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroInfoCol: { flex: 1, gap: 4 },
  heroName: {
    fontSize: 21,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 27,
  },
  heroCred: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  heroNip: {
    fontSize: 11,
    color: colors.textMuted,
  },
  periodeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 6,
  },
  periodeHighlight: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  periodeSub: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  portraitWrap: {
    position: 'relative',
  },
  portraitImg: {
    width: 96,
    height: 112,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  portraitFallback: {
    width: 96,
    height: 112,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portraitInitials: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
  },
  cameraMini: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.secondary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginTop: -26,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricVal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 2,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  segBar: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  segTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  segTabActive: {
    borderBottomColor: colors.primary,
  },
  segTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  segTabTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },
  bodyCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  bodyParagraph: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  twoColCards: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  miniInfoCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 4,
  },
  miniLabel: {
    fontSize: 11,
    color: colors.textMuted,
  },
  miniValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  sysList: { gap: spacing.xs },
  sysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sysKey: { fontSize: 13, color: colors.textSecondary },
  sysVal: { fontSize: 13, fontWeight: '700', color: colors.primary },
  ctaButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  ctaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 43, 54, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.primary },
  formGap: { gap: spacing.sm, paddingBottom: 24 },
  photoPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primaryMuted,
    backgroundColor: colors.primaryLight,
  },
  photoPickerText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  rowInputs: { flexDirection: 'row', gap: spacing.sm },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  bioCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bioIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bioTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  bioSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
});
