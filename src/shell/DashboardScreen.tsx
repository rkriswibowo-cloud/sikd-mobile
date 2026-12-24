import React, { useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../core/authStore';
import { useConfirm } from '../core/confirmStore';
import type { AppModule } from '../core/moduleTypes';
import { colors, radius, spacing } from '../core/theme';
import { useToast } from '../core/toastStore';
import { useVisiMisi } from '../core/visiMisiStore';

const campusHeroImg = require('../../assets/campus-hero.png');

interface DashboardScreenProps {
  modules: AppModule[];
  onOpenModule: (moduleId: string, subMenuId?: string) => void;
  onOpenModulesCatalog: () => void;
}

export function DashboardScreen({
  modules,
  onOpenModule,
  onOpenModulesCatalog,
}: DashboardScreenProps) {
  const { user, logout } = useAuth();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { visiMisi } = useVisiMisi();
  const [visiModalVisible, setVisiModalVisible] = useState(false);

  const confirmLogout = () => {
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
  };

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting Header */}
        <View style={styles.topHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroHeading}>Sistem Informasi</Text>
            <Text style={styles.heroHeading}>
              Kinerja <Text style={styles.heroHeadingAccent}>Dekan</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => onOpenModule('manajemen-rapat', 'undangan')}
            >
              <Ionicons
                name="notifications"
                size={21}
                color={colors.primary}
              />
              <View style={styles.bellDot} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={confirmLogout}
              accessibilityLabel="Logout"
            >
              <Ionicons
                name="log-out-outline"
                size={21}
                color={colors.danger}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Campus Illustration Front Banner */}
        <View style={styles.campusBannerCard}>
          <Image
            source={campusHeroImg}
            style={styles.campusBannerImage}
            resizeMode="contain"
          />
          <View style={styles.campusBannerFooter}>
            <View style={styles.campusTagRow}>
              <View style={styles.campusDot} />
              <Text style={styles.campusBannerTitle}>
                Universitas Anwar Medika
              </Text>
            </View>
            <View style={styles.campusBadge}>
              <Text style={styles.campusBadgeText}>Dekanat Portal</Text>
            </View>
          </View>
        </View>

        {/* Hero Section Card: Visi & Misi Fakultas */}
        <View style={styles.heroCard}>
          <View style={styles.heroCardDecoCircle} />
          <View style={styles.visiBadge}>
            <Ionicons name="sparkles" size={14} color={colors.secondary} />
            <Text style={styles.visiBadgeText}>VISI & MISI FAKULTAS</Text>
          </View>

          <Text style={styles.visiText}>{visiMisi.visi}</Text>
          <Text style={styles.misiText}>{visiMisi.misiSingkat}</Text>

          <View style={styles.heroCardFooter}>
            <TouchableOpacity
              style={styles.ctaPill}
              onPress={() => setVisiModalVisible(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.ctaPillText}>Detail Visi & Misi</Text>
            </TouchableOpacity>
            <Text style={styles.periodeText}>{visiMisi.periodeRenstra}</Text>
          </View>
        </View>

        {/* Section Title */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Manajemen Rapat</Text>
          <TouchableOpacity onPress={() => onOpenModule('manajemen-rapat')}>
            <Text style={styles.sectionLink}>Buka Semua</Text>
          </TouchableOpacity>
        </View>

        {/* 2-Column Staggered Bento Grid */}
        <View style={styles.bentoGrid}>
          {/* Left Column */}
          <View style={styles.bentoCol}>
            {/* Card 1: Undangan Rapat (White) */}
            <TouchableOpacity
              style={[styles.bentoCard, styles.cardWhite]}
              onPress={() => onOpenModule('manajemen-rapat', 'undangan')}
              activeOpacity={0.8}
            >
              <View style={styles.cardIconLight}>
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.bentoTitle}>Undangan Rapat</Text>
              <Text style={styles.bentoMeta}>3 Undangan • 1 Terjadwal</Text>
              <View style={styles.tagChip}>
                <Text style={styles.tagChipText}>Softfile & Drive</Text>
              </View>
            </TouchableOpacity>

            {/* Card 2: Foto Rapat (Tall Soft Peach) */}
            <TouchableOpacity
              style={[styles.bentoCard, styles.cardPeach, styles.cardTall]}
              onPress={() => onOpenModule('manajemen-rapat', 'foto')}
              activeOpacity={0.8}
            >
              <View>
                <Text style={styles.bentoTitle}>Foto Rapat</Text>
                <Text style={styles.bentoMeta}>2 Dokumentasi</Text>
              </View>

              <View style={styles.illustrationBox}>
                <View style={styles.illustrationCircle}>
                  <Ionicons
                    name="camera"
                    size={32}
                    color={colors.secondary}
                  />
                </View>
                <Text style={styles.illustrationCaption}>
                  Galeri kegiatan dekanat
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Right Column */}
          <View style={styles.bentoCol}>
            {/* Card 3: Daftar Hadir (Soft Peach) */}
            <TouchableOpacity
              style={[styles.bentoCard, styles.cardPeach]}
              onPress={() => onOpenModule('manajemen-rapat', 'daftar-hadir')}
              activeOpacity={0.8}
            >
              <View style={styles.cardIconPeach}>
                <Ionicons
                  name="people-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.bentoTitle}>Daftar Hadir</Text>
              <Text style={styles.bentoMeta}>83% Kehadiran</Text>
            </TouchableOpacity>

            {/* Card 4: Notulensi Rapat (White) */}
            <TouchableOpacity
              style={[styles.bentoCard, styles.cardWhite]}
              onPress={() => onOpenModule('manajemen-rapat', 'notulensi')}
              activeOpacity={0.8}
            >
              <View style={styles.cardIconLight}>
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <Text style={styles.bentoTitle}>Notulensi Rapat</Text>
              <Text style={styles.bentoMeta}>1/2 Tindak Lanjut</Text>
            </TouchableOpacity>

            {/* Card 5: Click to View More Modules (Deep Teal) */}
            <TouchableOpacity
              style={[styles.bentoCard, styles.cardDark]}
              onPress={onOpenModulesCatalog}
              activeOpacity={0.85}
            >
              <Text style={styles.bentoTitleDark}>Modul Lainnya</Text>
              <Text style={styles.bentoMetaDark}>
                {modules.length} aktif • +3 segera
              </Text>
              <View style={styles.darkArrowRow}>
                <Text style={styles.darkArrowText}>Lihat Katalog</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.secondary} />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Modal Detail Visi & Misi Fakultas */}
      <Modal visible={visiModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Visi & Misi Fakultas</Text>
              <TouchableOpacity onPress={() => setVisiModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <View style={styles.modalVisiBox}>
                <Text style={styles.modalSectionLabel}>VISI FAKULTAS</Text>
                <Text style={styles.modalVisiText}>{visiMisi.visi}</Text>
              </View>

              <Text style={styles.modalSectionLabel}>MISI FAKULTAS</Text>
              {visiMisi.misiLengkap.map((misi, index) => (
                <View key={misi} style={styles.misiItem}>
                  <View style={styles.misiNumBadge}>
                    <Text style={styles.misiNumText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.misiItemText}>{misi}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: 32,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  heroHeading: {
    fontSize: 27,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 34,
  },
  heroHeadingAccent: {
    color: colors.secondary,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  bellDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  campusBannerCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    gap: spacing.xs,
  },
  campusBannerImage: {
    width: '100%',
    height: 150,
  },
  campusBannerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  campusTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  campusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  campusBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  campusBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  campusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.sm,
    overflow: 'hidden',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 5,
  },
  heroCardDecoCircle: {
    position: 'absolute',
    right: -35,
    top: -35,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  visiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  visiBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#FDE68A',
  },
  visiText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 28,
    marginTop: 4,
  },
  misiText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#D9E4EA',
    lineHeight: 22,
    marginTop: 2,
  },
  heroCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  ctaPill: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  ctaPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  periodeText: {
    fontSize: 12,
    color: '#9FB3BF',
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.secondary,
  },
  bentoGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  bentoCol: {
    flex: 1,
    gap: spacing.md,
  },
  bentoCard: {
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardWhite: {
    backgroundColor: colors.surface,
  },
  cardPeach: {
    backgroundColor: colors.peach,
  },
  cardDark: {
    backgroundColor: colors.primary,
  },
  cardTall: {
    minHeight: 190,
    justifyContent: 'space-between',
  },
  cardIconLight: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  cardIconPeach: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255,255,255,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  bentoTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  bentoMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  tagChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    marginTop: 4,
  },
  tagChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.warning,
  },
  illustrationBox: {
    alignItems: 'center',
    gap: 8,
    paddingTop: spacing.sm,
  },
  illustrationCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationCaption: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  bentoTitleDark: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bentoMetaDark: {
    fontSize: 12,
    color: '#B8CBD4',
  },
  darkArrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  darkArrowText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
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
    padding: spacing.xl,
    maxHeight: '82%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.primary,
  },
  modalBody: {
    gap: spacing.md,
    paddingBottom: 24,
  },
  modalVisiBox: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: 6,
  },
  modalSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.secondary,
  },
  modalVisiText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 26,
  },
  misiItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
  misiNumBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  misiNumText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },
  misiItemText: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    lineHeight: 20,
  },
});
