import React, { useMemo, useState } from 'react';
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
import { useResponsive } from '../core/useResponsive';
import { useVisiMisi } from '../core/visiMisiStore';
import { useManajemenRapat } from '../modules/manajemen-rapat/store';

const campusHeroImg = require('../../assets/campus-hero.png');

interface DashboardScreenProps {
  modules: AppModule[];
  onOpenModule: (moduleId: string, subMenuId?: string) => void;
  onOpenModulesCatalog: () => void;
}

interface DashboardNotification {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  icon: keyof typeof Ionicons.glyphMap;
  toneColor: string;
  toneBg: string;
  targetSubMenu: 'undangan' | 'notulensi';
}

export function DashboardScreen({
  modules,
  onOpenModule,
  onOpenModulesCatalog,
}: DashboardScreenProps) {
  const { user, logout } = useAuth();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop } = useResponsive();
  const { visiMisi } = useVisiMisi();
  const { invitations, attendance, photos, minutes } = useManajemenRapat();
  const [visiModalVisible, setVisiModalVisible] = useState(false);
  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<Record<string, boolean>>({});

  const notifications = useMemo<DashboardNotification[]>(() => {
    const items: DashboardNotification[] = [];

    invitations
      .filter((inv) => inv.status === 'Berlangsung' || inv.status === 'Terjadwal')
      .forEach((inv) => {
        items.push({
          id: `inv-${inv.id}-${inv.status}`,
          title: inv.judul,
          subtitle: `${inv.tanggal} • ${inv.waktu} • ${inv.lokasi}`,
          tag: inv.status === 'Berlangsung' ? 'Sedang Berlangsung' : 'Rapat Terjadwal',
          icon: 'calendar-outline',
          toneColor: inv.status === 'Berlangsung' ? colors.warning : colors.primary,
          toneBg: inv.status === 'Berlangsung' ? colors.warningBg : colors.primaryLight,
          targetSubMenu: 'undangan',
        });
      });

    minutes.forEach((m) => {
      m.tindakLanjut
        .filter((act) => !act.selesai)
        .forEach((act) => {
          items.push({
            id: `act-${m.id}-${act.id}`,
            title: act.tugas,
            subtitle: `PIC: ${act.penanggungJawab} • Tenggat: ${act.tenggat}`,
            tag: 'Tindak Lanjut',
            icon: 'checkbox-outline',
            toneColor: colors.secondary,
            toneBg: colors.secondaryLight,
            targetSubMenu: 'notulensi',
          });
        });
    });

    return items;
  }, [invitations, minutes]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotifIds[n.id]).length,
    [notifications, readNotifIds]
  );

  const handleOpenNotification = (item: DashboardNotification) => {
    setReadNotifIds((prev) => ({ ...prev, [item.id]: true }));
    setNotifModalVisible(false);
    onOpenModule('manajemen-rapat', item.targetSubMenu);
  };

  const handleMarkAllRead = () => {
    const next: Record<string, boolean> = {};
    notifications.forEach((n) => {
      next[n.id] = true;
    });
    setReadNotifIds(next);
    showToast('Semua notifikasi ditandai sudah dibaca.', 'success');
  };

  const totalRapat = invitations.length;
  const totalTerjadwal = invitations.filter(
    (i) => i.status === 'Terjadwal'
  ).length;
  const totalHadir = attendance.filter((r) => r.status === 'Hadir').length;
  const kehadiranPct =
    attendance.length > 0
      ? Math.round((totalHadir / attendance.length) * 100)
      : 0;
  const totalFoto = photos.length;
  const totalActionItems = minutes.reduce(
    (sum, m) => sum + m.tindakLanjut.length,
    0
  );
  const doneActionItems = minutes.reduce(
    (sum, m) => sum + m.tindakLanjut.filter((a) => a.selesai).length,
    0
  );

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
        {/* Mobile / APK Top Greeting Header */}
        {!isWebDesktop ? (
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
                onPress={() => setNotifModalVisible(true)}
                accessibilityLabel="Notifikasi"
              >
                <Ionicons
                  name="notifications"
                  size={21}
                  color={colors.primary}
                />
                {unreadCount > 0 ? (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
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
        ) : null}

        {/* Hero Row: Desktop has 2 columns (Visi Misi + Quick Stats); Mobile/APK keeps single Hero Card */}
        <View style={isWebDesktop ? styles.desktopHeroRow : undefined}>
          <View
            style={[
              styles.heroCard,
              isWebDesktop && { flex: 1.7, minHeight: 245 },
            ]}
          >
            <View style={styles.heroCardDecoCircle} />
            <Image
              source={campusHeroImg}
              style={styles.heroCampusBg}
              resizeMode="contain"
            />

            <View style={styles.heroRightContent}>
              <View style={styles.visiBadge}>
                <Ionicons name="sparkles" size={13} color={colors.secondary} />
                <Text style={styles.visiBadgeText}>VISI & MISI FAKULTAS</Text>
              </View>

              <Text style={styles.visiText}>{visiMisi.visi}</Text>
              <Text style={styles.misiText}>{visiMisi.misiSingkat}</Text>

              <View style={styles.heroCardFooter}>
                <Text style={styles.periodeText}>{visiMisi.periodeRenstra}</Text>
                <TouchableOpacity
                  style={styles.ctaPill}
                  onPress={() => setVisiModalVisible(true)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.ctaPillText}>Detail Visi & Misi</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {isWebDesktop ? (
            <View style={styles.desktopSummaryPanel}>
              <Text style={styles.desktopSummaryTitle}>Ringkasan Dekanat</Text>
              <View style={styles.desktopStatGrid}>
                <View style={styles.desktopStatBox}>
                  <Text style={styles.desktopStatNum}>{totalRapat}</Text>
                  <Text style={styles.desktopStatLabel}>Total Rapat</Text>
                </View>
                <View style={styles.desktopStatBox}>
                  <Text style={[styles.desktopStatNum, { color: colors.secondary }]}>
                    {totalTerjadwal}
                  </Text>
                  <Text style={styles.desktopStatLabel}>Terjadwal</Text>
                </View>
                <View style={styles.desktopStatBox}>
                  <Text style={[styles.desktopStatNum, { color: colors.success }]}>
                    {kehadiranPct}%
                  </Text>
                  <Text style={styles.desktopStatLabel}>Kehadiran</Text>
                </View>
                <View style={styles.desktopStatBox}>
                  <Text style={styles.desktopStatNum}>{modules.length}</Text>
                  <Text style={styles.desktopStatLabel}>Modul Aktif</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.desktopQuickBtn}
                onPress={() => onOpenModule('manajemen-rapat', 'undangan')}
              >
                <Ionicons name="add-circle-outline" size={16} color="#fff" />
                <Text style={styles.desktopQuickBtnText}>
                  Kelola Undangan Rapat
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        {/* Section Title */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Manajemen Rapat</Text>
          <TouchableOpacity onPress={() => onOpenModule('manajemen-rapat')}>
            <Text style={styles.sectionLink}>Buka Semua</Text>
          </TouchableOpacity>
        </View>

        {isWebDesktop ? (
          <>
            <View style={styles.desktopBentoRow}>
              <TouchableOpacity
                style={[styles.bentoCard, styles.cardWhite, styles.desktopBentoItem]}
                onPress={() => onOpenModule('manajemen-rapat', 'undangan')}
                activeOpacity={0.8}
              >
                <View style={styles.cardIconLight}>
                  <Ionicons name="mail-outline" size={20} color={colors.primary} />
                </View>
                <Text style={styles.bentoTitle}>Undangan Rapat</Text>
                <Text style={styles.bentoMeta}>CRUD Surat • Softfile & Drive</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bentoCard, styles.cardPeach, styles.desktopBentoItem]}
                onPress={() => onOpenModule('manajemen-rapat', 'daftar-hadir')}
                activeOpacity={0.8}
              >
                <View style={styles.cardIconPeach}>
                  <Ionicons name="people-outline" size={20} color={colors.primary} />
                </View>
                <Text style={styles.bentoTitle}>Daftar Hadir</Text>
                <Text style={styles.bentoMeta}>
                  {kehadiranPct}% Kehadiran Peserta
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bentoCard, styles.cardPeach, styles.desktopBentoItem]}
                onPress={() => onOpenModule('manajemen-rapat', 'foto')}
                activeOpacity={0.8}
              >
                <View style={styles.cardIconPeach}>
                  <Ionicons name="camera" size={20} color={colors.secondary} />
                </View>
                <Text style={styles.bentoTitle}>Foto Rapat</Text>
                <Text style={styles.bentoMeta}>
                  {totalFoto} Dokumentasi Kegiatan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bentoCard, styles.cardWhite, styles.desktopBentoItem]}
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
                <Text style={styles.bentoMeta}>
                  {doneActionItems}/{totalActionItems} Tindak Lanjut Selesai
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.bentoCard, styles.cardDark, styles.desktopModuleBanner]}
              onPress={onOpenModulesCatalog}
              activeOpacity={0.85}
            >
              <View>
                <Text style={styles.bentoTitleDark}>
                  Modul Dekanat Lainnya (Renstra, Renop, Program Kerja)
                </Text>
                <Text style={styles.bentoMetaDark}>
                  {modules.length} modul aktif • +3 modul coming soon
                </Text>
              </View>
              <View style={styles.darkArrowRow}>
                <Text style={styles.darkArrowText}>Lihat Katalog</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.secondary} />
              </View>
            </TouchableOpacity>
          </>
        ) : (
          /* Mobile & APK 2-Column Staggered Bento Grid (Unchanged) */
          <View style={styles.bentoGrid}>
            <View style={styles.bentoCol}>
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
                <Text style={styles.bentoMeta}>
                  {totalRapat} Undangan • {totalTerjadwal} Terjadwal
                </Text>
                <View style={styles.tagChip}>
                  <Text style={styles.tagChipText}>Softfile & Drive</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.bentoCard, styles.cardPeach, styles.cardTall]}
                onPress={() => onOpenModule('manajemen-rapat', 'foto')}
                activeOpacity={0.8}
              >
                <View>
                  <Text style={styles.bentoTitle}>Foto Rapat</Text>
                  <Text style={styles.bentoMeta}>{totalFoto} Dokumentasi</Text>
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

            <View style={styles.bentoCol}>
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
                <Text style={styles.bentoMeta}>{kehadiranPct}% Kehadiran</Text>
              </TouchableOpacity>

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
                <Text style={styles.bentoMeta}>
                  {doneActionItems}/{totalActionItems} Tindak Lanjut
                </Text>
              </TouchableOpacity>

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
        )}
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

      {/* Modal Pusat Notifikasi */}
      <Modal
        visible={notifModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.modalTitle}>Pusat Notifikasi</Text>
                {unreadCount > 0 ? (
                  <View style={styles.notifCountPill}>
                    <Text style={styles.notifCountText}>{unreadCount} baru</Text>
                  </View>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {unreadCount > 0 ? (
                  <TouchableOpacity onPress={handleMarkAllRead}>
                    <Text style={styles.markReadText}>Tandai Dibaca</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                  <Ionicons name="close" size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm, paddingBottom: 16 }}
            >
              {notifications.length === 0 ? (
                <View style={styles.notifEmptyWrap}>
                  <Ionicons
                    name="notifications-off-outline"
                    size={36}
                    color={colors.textMuted}
                  />
                  <Text style={styles.notifEmptyTitle}>Tidak Ada Notifikasi</Text>
                  <Text style={styles.notifEmptySub}>
                    Semua jadwal rapat dan rencana tindak lanjut sudah selesai.
                  </Text>
                </View>
              ) : (
                notifications.map((item) => {
                  const isUnread = !readNotifIds[item.id];
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.notifItem,
                        isUnread && styles.notifItemUnread,
                      ]}
                      onPress={() => handleOpenNotification(item)}
                      activeOpacity={0.8}
                    >
                      <View
                        style={[
                          styles.notifIconWrap,
                          { backgroundColor: item.toneBg },
                        ]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={18}
                          color={item.toneColor}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={styles.notifTagRow}>
                          <Text
                            style={[styles.notifTag, { color: item.toneColor }]}
                          >
                            {item.tag}
                          </Text>
                          {isUnread ? <View style={styles.notifUnreadDot} /> : null}
                        </View>
                        <Text style={styles.notifTitle} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={styles.notifSub} numberOfLines={2}>
                          {item.subtitle}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  );
                })
              )}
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
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  bellBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  notifCountPill: {
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  notifCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  notifEmptyWrap: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: 6,
  },
  notifEmptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  notifEmptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  notifItemUnread: {
    backgroundColor: colors.surface,
    borderColor: colors.peachBorder,
  },
  notifIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTag: {
    fontSize: 11,
    fontWeight: '700',
  },
  notifUnreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  notifSub: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  heroCard: {
    backgroundColor: '#E8F0FC',
    borderRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.lg,
    minHeight: 235,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D0DFF5',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 4,
  },
  heroCardDecoCircle: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 107, 0, 0.10)',
  },
  heroCampusBg: {
    position: 'absolute',
    left: -10,
    bottom: -2,
    width: 245,
    height: 112,
    opacity: 0.92,
  },
  heroRightContent: {
    alignItems: 'flex-end',
    paddingLeft: 76,
    gap: 6,
  },
  visiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  visiBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#FFFFFF',
  },
  visiText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    lineHeight: 25,
    textAlign: 'right',
    marginTop: 4,
  },
  misiText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textSecondary,
    lineHeight: 20,
    textAlign: 'right',
    backgroundColor: 'rgba(232, 240, 252, 0.72)',
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  heroCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  ctaPill: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.full,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  ctaPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  periodeText: {
    fontSize: 11,
    color: colors.primaryMuted,
    fontWeight: '700',
    backgroundColor: 'rgba(232, 240, 252, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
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
  desktopHeroRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'stretch',
  },
  desktopSummaryPanel: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'space-between',
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  desktopSummaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  desktopStatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  desktopStatBox: {
    width: '48%',
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
  desktopStatNum: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  desktopStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  desktopQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.secondary,
    paddingVertical: 11,
    borderRadius: radius.sm,
  },
  desktopQuickBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  desktopBentoRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  desktopBentoItem: {
    flex: 1,
  },
  desktopModuleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
