import React, { useMemo, useState } from 'react';
import {
  Image,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../core/authStore';
import { useConfirm } from '../core/confirmStore';
import type { AppModule } from '../core/moduleTypes';
import { colors, radius, spacing } from '../core/theme';
import { useToast } from '../core/toastStore';
import { useResponsive } from '../core/useResponsive';
import { useVisiMisi } from '../core/visiMisiStore';
import { useManajemenRapat } from '../modules/manajemen-rapat/store';
import { useProgramKerja } from '../modules/program-kerja/store';

const campusHeroImg = require('../../assets/campus-hero.png');
const batikKawungOverlayImg = require('../../assets/batik-kawung-overlay.png');

const NOTIF_MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  agt: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

function parseNotifDate(value: string): Date | null {
  const s = (value || '').trim();
  if (!s || s === '-') return null;
  const idMatch = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (idMatch) {
    const day = parseInt(idMatch[1], 10);
    const mIdx = NOTIF_MONTH_MAP[idMatch[2].toLowerCase().slice(0, 3)];
    const year = parseInt(idMatch[3], 10);
    if (mIdx !== undefined && day >= 1 && day <= 31) {
      return new Date(year, mIdx, day);
    }
  }
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    return new Date(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10) - 1,
      parseInt(isoMatch[3], 10)
    );
  }
  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return new Date(
      parseInt(dmyMatch[3], 10),
      parseInt(dmyMatch[2], 10) - 1,
      parseInt(dmyMatch[1], 10)
    );
  }
  return null;
}

function isPastDate(value: string): boolean {
  const d = parseNotifDate(value);
  if (!d) return false;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return d.getTime() < todayStart.getTime();
}

interface DashboardScreenProps {
  modules: AppModule[];
  onOpenModule: (moduleId: string, subMenuId?: string) => void;
  onOpenModulesCatalog: () => void;
  readNotifIds?: Record<string, boolean>;
  onMarkNotifRead?: (id: string) => void;
  onMarkAllNotifsRead?: (ids: string[]) => void;
}

type NotifCategory = 'rapat' | 'tindak-lanjut' | 'proker';

interface DashboardNotification {
  id: string;
  category: NotifCategory;
  priority: number;
  title: string;
  subtitle: string;
  tag: string;
  icon: keyof typeof Ionicons.glyphMap;
  toneColor: string;
  toneBg: string;
  targetModule: 'manajemen-rapat' | 'program-kerja';
  targetSubMenu?: 'undangan' | 'notulensi';
}

export function DashboardScreen({
  modules,
  onOpenModule,
  onOpenModulesCatalog,
  readNotifIds = {},
  onMarkNotifRead,
  onMarkAllNotifsRead,
}: DashboardScreenProps) {
  const { user, logout } = useAuth();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop, isWebWide, isWebFourCol } = useResponsive();
  const { visiMisi } = useVisiMisi();
  const { invitations, attendance, photos, minutes } = useManajemenRapat();
  const { items: programKerjaItems } = useProgramKerja();
  const [visiModalVisible, setVisiModalVisible] = useState(false);
  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'semua' | NotifCategory>(
    'semua'
  );
  const [mobileFilter, setMobileFilter] = useState<string>('semua');

  const notifications = useMemo<DashboardNotification[]>(() => {
    const items: DashboardNotification[] = [];

    // 1. Rapat Berlangsung & Terjadwal
    invitations
      .filter(
        (inv) => inv.status === 'Berlangsung' || inv.status === 'Terjadwal'
      )
      .forEach((inv) => {
        const isLive = inv.status === 'Berlangsung';
        items.push({
          id: `inv-${inv.id}-${inv.status}`,
          category: 'rapat',
          priority: isLive ? 1 : 2,
          title: inv.judul,
          subtitle: `${inv.tanggal} • ${inv.waktu} • ${inv.lokasi}`,
          tag: isLive ? 'Sedang Berlangsung' : 'Rapat Terjadwal',
          icon: 'calendar-outline',
          toneColor: isLive ? colors.warning : colors.primary,
          toneBg: isLive ? colors.warningBg : colors.primaryLight,
          targetModule: 'manajemen-rapat',
          targetSubMenu: 'undangan',
        });
      });

    // 2. Notulensi: Tindak Lanjut (Action Items) & Tabel Notulensi yang belum selesai
    minutes.forEach((m) => {
      m.tindakLanjut
        .filter((act) => !act.selesai)
        .forEach((act) => {
          const overdue = isPastDate(act.tenggat);
          items.push({
            id: `act-${m.id}-${act.id}`,
            category: 'tindak-lanjut',
            priority: overdue ? 0 : 2,
            title: act.tugas,
            subtitle: `PIC: ${act.penanggungJawab || '-'} • Tenggat: ${act.tenggat || '-'}`,
            tag: overdue ? 'Lewat Tenggat' : 'Tindak Lanjut',
            icon: overdue ? 'alert-circle-outline' : 'checkbox-outline',
            toneColor: overdue ? colors.danger : colors.secondary,
            toneBg: overdue ? colors.dangerBg : colors.secondaryLight,
            targetModule: 'manajemen-rapat',
            targetSubMenu: 'notulensi',
          });
        });

      (m.tabelNotulensi ?? [])
        .filter((row) => !row.selesai)
        .forEach((row) => {
          items.push({
            id: `row-${m.id}-${row.id}`,
            category: 'tindak-lanjut',
            priority: 3,
            title: row.agenda,
            subtitle: `PIC: ${row.pic || '-'} • ${row.rencanaTindakLanjut || row.pembahasan}`,
            tag: 'Tabel Notulensi',
            icon: 'document-text-outline',
            toneColor: colors.primary,
            toneBg: colors.primaryLight,
            targetModule: 'manajemen-rapat',
            targetSubMenu: 'notulensi',
          });
        });
    });

    // 3. Program Kerja yang Berjalan atau Tidak Selesai
    programKerjaItems
      .filter(
        (pk) => pk.status === 'Tidak Selesai' || pk.status === 'Berjalan'
      )
      .forEach((pk) => {
        const failed = pk.status === 'Tidak Selesai';
        items.push({
          id: `pk-${pk.id}-${pk.status}`,
          category: 'proker',
          priority: failed ? 1 : 4,
          title: pk.namaProgram,
          subtitle: `${pk.unit} • Bulan: ${pk.bulan} • Status: ${pk.status}`,
          tag: failed ? 'Proker Tidak Selesai' : 'Proker Berjalan',
          icon: failed ? 'warning-outline' : 'briefcase-outline',
          toneColor: failed ? colors.danger : colors.warning,
          toneBg: failed ? colors.dangerBg : colors.warningBg,
          targetModule: 'program-kerja',
        });
      });

    return items.sort((a, b) => a.priority - b.priority);
  }, [invitations, minutes, programKerjaItems]);

  const filteredNotifications = useMemo(
    () =>
      notifFilter === 'semua'
        ? notifications
        : notifications.filter((n) => n.category === notifFilter),
    [notifications, notifFilter]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotifIds[n.id]).length,
    [notifications, readNotifIds]
  );

  const handleOpenNotification = (item: DashboardNotification) => {
    onMarkNotifRead?.(item.id);
    setNotifModalVisible(false);
    onOpenModule(item.targetModule, item.targetSubMenu);
  };

  const handleMarkAllRead = () => {
    onMarkAllNotifsRead?.(notifications.map((n) => n.id));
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

        {/* Hero Row: Desktop has 2 columns when wide; stacks cleanly when zoomed in; Mobile/APK keeps single Hero Card */}
        <View
          style={
            isWebDesktop
              ? [
                  styles.desktopHeroRow,
                  !isWebWide && styles.desktopHeroRowStacked,
                ]
              : undefined
          }
        >
          <View
            style={[
              styles.heroCard,
              isWebDesktop &&
                (isWebWide
                  ? { flex: 1.7, minHeight: 245, minWidth: 0 }
                  : { width: '100%', minHeight: 225 }),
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
            <View
              style={[
                styles.desktopSummaryPanel,
                !isWebWide && { width: '100%' },
              ]}
            >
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
                style={[
                  styles.bentoCard,
                  styles.cardWhite,
                  isWebFourCol
                    ? styles.desktopBentoItem
                    : styles.desktopBentoItemHalf,
                ]}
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
                style={[
                  styles.bentoCard,
                  styles.cardPeach,
                  isWebFourCol
                    ? styles.desktopBentoItem
                    : styles.desktopBentoItemHalf,
                ]}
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
                style={[
                  styles.bentoCard,
                  styles.cardPeach,
                  isWebFourCol
                    ? styles.desktopBentoItem
                    : styles.desktopBentoItemHalf,
                ]}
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
                style={[
                  styles.bentoCard,
                  styles.cardWhite,
                  isWebFourCol
                    ? styles.desktopBentoItem
                    : styles.desktopBentoItemHalf,
                ]}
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
                  Modul Dekanat Lainnya (Renop)
                </Text>
                <Text style={styles.bentoMetaDark}>
                  {modules.length} modul aktif • +1 modul coming soon
                </Text>
              </View>
              <View style={styles.darkArrowRow}>
                <Text style={styles.darkArrowText}>Lihat Katalog</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.secondary} />
              </View>
            </TouchableOpacity>
          </>
        ) : (
          /* Mobile & APK Colorful Stacked Cards (Reference Style) */
          <View style={styles.mobileCardsWrap}>
            {/* Extended Menu Category Strip: active shows icon + label, others icon only */}
            <View style={styles.categoryStripExtended}>
              {[
                {
                  id: 'semua',
                  label: 'Semua',
                  icon: 'grid' as const,
                  iconColor: '#6D28D9',
                  iconBg: '#EDE9FE',
                },
                {
                  id: 'undangan',
                  label: 'Undangan',
                  icon: 'mail' as const,
                  iconColor: '#1D4ED8',
                  iconBg: '#DBEAFE',
                },
                {
                  id: 'daftar-hadir',
                  label: 'Hadir',
                  icon: 'people' as const,
                  iconColor: '#15803D',
                  iconBg: '#DCFCE7',
                },
                {
                  id: 'foto',
                  label: 'Foto',
                  icon: 'camera' as const,
                  iconColor: '#B45309',
                  iconBg: '#FEF3C7',
                },
                {
                  id: 'notulensi',
                  label: 'Notulensi',
                  icon: 'document-text' as const,
                  iconColor: '#DC2626',
                  iconBg: '#FEE2E2',
                },
                {
                  id: 'modul',
                  label: 'Modul',
                  icon: 'apps' as const,
                  iconColor: '#EA580C',
                  iconBg: '#FFEDD5',
                },
              ].map((cat) => {
                const isSelected = mobileFilter === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryPill,
                      !isSelected && styles.categoryPillIconOnly,
                      isSelected && styles.categoryPillActive,
                    ]}
                    onPress={() => {
                      if (Platform.OS !== 'web') {
                        LayoutAnimation.configureNext(
                          LayoutAnimation.create(
                            220,
                            LayoutAnimation.Types.easeInEaseOut,
                            LayoutAnimation.Properties.opacity
                          )
                        );
                      }
                      setMobileFilter(cat.id);
                    }}
                    activeOpacity={0.8}
                    accessibilityLabel={cat.label}
                  >
                    <View
                      style={[
                        styles.categoryIconCircle,
                        { backgroundColor: cat.iconBg },
                      ]}
                    >
                      <Ionicons
                        name={cat.icon}
                        size={18}
                        color={cat.iconColor}
                      />
                    </View>
                    {isSelected ? (
                      <Text
                        style={[
                          styles.categoryPillText,
                          styles.categoryPillTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {cat.label}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Colorful Cards: Compact Bento Grid (50:50, 30:70, Banner) on 'Semua', full-width on specific filter */}
            {(() => {
              const allCards = [
                {
                  id: 'undangan',
                  kicker: 'AGENDA',
                  title: 'Undangan Rapat\nSoftfile & Drive',
                  compactTitle: 'Undangan\nRapat',
                  bg: '#061B3A',
                  batikTint: '#FFFFFF',
                  batikOpacity: 0.14,
                  kickerColor: '#93C5FD',
                  textColor: '#FFFFFF',
                  topIcon: 'bookmark-outline' as const,
                  topIconColor: 'rgba(255,255,255,0.85)',
                  arrowColor: '#061B3A',
                  countLabel: `+${totalRapat} surat`,
                  stackIcons: [
                    { icon: 'mail' as const, bg: '#2563EB', fg: '#FFFFFF' },
                    { icon: 'calendar' as const, bg: '#0EA5E9', fg: '#FFFFFF' },
                    { icon: 'attach' as const, bg: '#F97316', fg: '#FFFFFF' },
                  ],
                  onPress: () => onOpenModule('manajemen-rapat', 'undangan'),
                },
                {
                  id: 'daftar-hadir',
                  kicker: 'PRESENSI',
                  title: 'Daftar Hadir &\nRekap Kehadiran',
                  compactTitle: 'Daftar\nHadir',
                  bg: '#15803D',
                  batikTint: '#FFFFFF',
                  batikOpacity: 0.15,
                  kickerColor: '#BBF7D0',
                  textColor: '#FFFFFF',
                  topIcon: 'checkmark-done-circle-outline' as const,
                  topIconColor: 'rgba(255,255,255,0.85)',
                  arrowColor: '#15803D',
                  countLabel: `${kehadiranPct}% hadir`,
                  stackIcons: [
                    { icon: 'people' as const, bg: '#16A34A', fg: '#FFFFFF' },
                    { icon: 'checkmark' as const, bg: '#FACC15', fg: '#0F172A' },
                    { icon: 'stats-chart' as const, bg: '#0D9488', fg: '#FFFFFF' },
                  ],
                  onPress: () => onOpenModule('manajemen-rapat', 'daftar-hadir'),
                },
                {
                  id: 'foto',
                  kicker: 'FOTO',
                  title: 'Foto Rapat &\nGaleri Kegiatan',
                  compactTitle: 'Foto\nRapat',
                  bg: '#F5B700',
                  batikTint: '#713F12',
                  batikOpacity: 0.18,
                  kickerColor: '#713F12',
                  textColor: '#0F172A',
                  topIcon: 'images-outline' as const,
                  topIconColor: '#1E293B',
                  arrowColor: '#0F172A',
                  countLabel: `+${totalFoto}`,
                  fullCountLabel: `+${totalFoto} foto`,
                  stackIcons: [
                    { icon: 'camera' as const, bg: '#0F172A', fg: '#FFFFFF' },
                    { icon: 'image' as const, bg: '#EA580C', fg: '#FFFFFF' },
                    { icon: 'sparkles' as const, bg: '#2563EB', fg: '#FFFFFF' },
                  ],
                  onPress: () => onOpenModule('manajemen-rapat', 'foto'),
                },
                {
                  id: 'notulensi',
                  kicker: 'TINDAK LANJUT',
                  title: 'Notulensi Rapat\n& Rencana Aksi',
                  compactTitle: 'Notulensi Rapat &\nRencana Aksi',
                  bg: '#1D4ED8',
                  batikTint: '#FFFFFF',
                  batikOpacity: 0.14,
                  kickerColor: '#BFDBFE',
                  textColor: '#FFFFFF',
                  topIcon: 'document-text-outline' as const,
                  topIconColor: 'rgba(255,255,255,0.85)',
                  arrowColor: '#1D4ED8',
                  countLabel: `${doneActionItems}/${totalActionItems} selesai`,
                  stackIcons: [
                    { icon: 'create' as const, bg: '#F97316', fg: '#FFFFFF' },
                    { icon: 'list' as const, bg: '#0EA5E9', fg: '#FFFFFF' },
                    { icon: 'flag' as const, bg: '#22C55E', fg: '#FFFFFF' },
                  ],
                  onPress: () => onOpenModule('manajemen-rapat', 'notulensi'),
                },
                {
                  id: 'modul',
                  kicker: 'KATALOG DEKANAT',
                  title: 'Modul Lainnya\n& Monitoring Prodi',
                  compactTitle: 'Modul Lainnya & Monitoring Prodi',
                  bg: '#EA580C',
                  batikTint: '#FFFFFF',
                  batikOpacity: 0.15,
                  kickerColor: '#FFEDD5',
                  textColor: '#FFFFFF',
                  topIcon: 'apps-outline' as const,
                  topIconColor: 'rgba(255,255,255,0.9)',
                  arrowColor: '#EA580C',
                  countLabel: `+${modules.length} modul aktif`,
                  stackIcons: [
                    { icon: 'ribbon' as const, bg: '#061B3A', fg: '#FFFFFF' },
                    { icon: 'briefcase' as const, bg: '#FACC15', fg: '#0F172A' },
                    { icon: 'folder-open' as const, bg: '#2563EB', fg: '#FFFFFF' },
                  ],
                  onPress: onOpenModulesCatalog,
                },
              ];

              const renderColorCard = (
                card: (typeof allCards)[number],
                variant: 'full' | 'half' | 'narrow30' | 'wide70' | 'banner'
              ) => {
                const isCompact = variant === 'half' || variant === 'narrow30' || variant === 'wide70';
                const isNarrow = variant === 'narrow30';
                const isBanner = variant === 'banner';

                return (
                  <TouchableOpacity
                    key={card.id}
                    style={[
                      styles.colorCard,
                      { backgroundColor: card.bg },
                      variant === 'half' && styles.colorCardBentoHalf,
                      variant === 'narrow30' && styles.colorCardNarrow30,
                      variant === 'wide70' && styles.colorCardWide70,
                      isBanner && styles.colorCardBentoBanner,
                    ]}
                    onPress={card.onPress}
                    activeOpacity={0.86}
                  >
                    {/* Kawung Batik motif overlay */}
                    <Image
                      source={batikKawungOverlayImg}
                      style={[
                        styles.colorCardBatikBg,
                        {
                          tintColor: card.batikTint,
                          opacity: card.batikOpacity,
                        },
                        isNarrow && styles.colorCardBatikNarrow,
                      ]}
                      resizeMode="cover"
                    />

                    {isBanner ? (
                      <View style={styles.bannerInnerRow}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={[
                              styles.colorCardKicker,
                              styles.colorCardKickerHalf,
                              { color: card.kickerColor },
                            ]}
                          >
                            {card.kicker}
                          </Text>
                          <Text
                            style={[
                              styles.colorCardTitleBanner,
                              { color: card.textColor },
                            ]}
                            numberOfLines={1}
                          >
                            {card.compactTitle}
                          </Text>
                          <Text
                            style={[
                              styles.colorCardCountHalf,
                              { color: card.kickerColor },
                            ]}
                          >
                            {card.countLabel}
                          </Text>
                        </View>
                        <View style={styles.colorCardArrowBtnBanner}>
                          <Ionicons
                            name="arrow-forward"
                            size={18}
                            color={card.arrowColor}
                          />
                        </View>
                      </View>
                    ) : isNarrow ? (
                      <View style={styles.narrowInner}>
                        <View style={styles.colorCardTopRow}>
                          <Ionicons
                            name={card.stackIcons[0].icon}
                            size={18}
                            color={card.textColor}
                          />
                          <Ionicons
                            name={card.topIcon}
                            size={15}
                            color={card.topIconColor}
                          />
                        </View>
                        <Text
                          style={[
                            styles.colorCardTitleNarrow,
                            { color: card.textColor },
                          ]}
                          numberOfLines={2}
                        >
                          {card.compactTitle}
                        </Text>
                        <View style={styles.colorCardBottomRow}>
                          <Text
                            style={[
                              styles.colorCardCountNarrow,
                              { color: card.textColor },
                            ]}
                          >
                            {card.countLabel}
                          </Text>
                          <View style={styles.colorCardArrowBtnNarrow}>
                            <Ionicons
                              name="arrow-forward"
                              size={14}
                              color={card.arrowColor}
                            />
                          </View>
                        </View>
                      </View>
                    ) : (
                      <>
                        {/* Top row: kicker & icon */}
                        <View style={styles.colorCardTopRow}>
                          <Text
                            style={[
                              styles.colorCardKicker,
                              isCompact && styles.colorCardKickerHalf,
                              { color: card.kickerColor },
                            ]}
                            numberOfLines={1}
                          >
                            {card.kicker}
                          </Text>
                          <Ionicons
                            name={card.topIcon}
                            size={isCompact ? 16 : 20}
                            color={card.topIconColor}
                          />
                        </View>

                        {/* Title */}
                        <Text
                          style={[
                            styles.colorCardTitle,
                            isCompact && styles.colorCardTitleHalf,
                            variant === 'wide70' && styles.colorCardTitleWide70,
                            { color: card.textColor },
                          ]}
                          numberOfLines={2}
                        >
                          {isCompact ? card.compactTitle : card.title}
                        </Text>

                        {/* Bottom row: icon stack + count & circular arrow */}
                        <View style={styles.colorCardBottomRow}>
                          <View style={styles.colorCardMetaRow}>
                            {variant === 'half' ? (
                              <View
                                style={[
                                  styles.avatarCircleHalf,
                                  { backgroundColor: card.stackIcons[0].bg },
                                ]}
                              >
                                <Ionicons
                                  name={card.stackIcons[0].icon}
                                  size={11}
                                  color={card.stackIcons[0].fg}
                                />
                              </View>
                            ) : (
                              <View style={styles.avatarStack}>
                                {card.stackIcons.map((si, idx) => (
                                  <View
                                    key={`${card.id}-ico-${idx}`}
                                    style={[
                                      variant === 'wide70'
                                        ? styles.avatarCircleWide70
                                        : styles.avatarCircle,
                                      {
                                        backgroundColor: si.bg,
                                        marginLeft: idx === 0 ? 0 : -8,
                                        zIndex: 3 - idx,
                                      },
                                    ]}
                                  >
                                    <Ionicons
                                      name={si.icon}
                                      size={variant === 'wide70' ? 11 : 13}
                                      color={si.fg}
                                    />
                                  </View>
                                ))}
                              </View>
                            )}
                            <Text
                              style={[
                                styles.colorCardCount,
                                isCompact && styles.colorCardCountHalf,
                                { color: card.textColor },
                              ]}
                              numberOfLines={1}
                            >
                              {variant === 'full' && card.fullCountLabel
                                ? card.fullCountLabel
                                : card.countLabel}
                            </Text>
                          </View>

                          <View
                            style={[
                              styles.colorCardArrowBtn,
                              isCompact && styles.colorCardArrowBtnHalf,
                            ]}
                          >
                            <Ionicons
                              name="arrow-forward"
                              size={isCompact ? 15 : 22}
                              color={card.arrowColor}
                            />
                          </View>
                        </View>
                      </>
                    )}
                  </TouchableOpacity>
                );
              };

              if (mobileFilter === 'semua') {
                return (
                  <View style={styles.colorBentoContainer}>
                    {/* Row 1: 50 : 50 */}
                    <View style={styles.bentoRow}>
                      {renderColorCard(allCards[0], 'half')}
                      {renderColorCard(allCards[1], 'half')}
                    </View>
                    {/* Row 2: 30 : 70 */}
                    <View style={styles.bentoRow}>
                      {renderColorCard(allCards[2], 'narrow30')}
                      {renderColorCard(allCards[3], 'wide70')}
                    </View>
                    {/* Row 3: Slim Banner */}
                    {renderColorCard(allCards[4], 'banner')}
                  </View>
                );
              }

              return (
                <View style={styles.colorCardList}>
                  {allCards
                    .filter((c) => c.id === mobileFilter)
                    .map((card) => renderColorCard(card, 'full'))}
                </View>
              );
            })()}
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

            {/* Category filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.notifFilterRow}
            >
              {[
                { id: 'semua' as const, label: 'Semua', count: notifications.length },
                {
                  id: 'rapat' as const,
                  label: 'Rapat',
                  count: notifications.filter((n) => n.category === 'rapat').length,
                },
                {
                  id: 'tindak-lanjut' as const,
                  label: 'Tindak Lanjut',
                  count: notifications.filter((n) => n.category === 'tindak-lanjut').length,
                },
                {
                  id: 'proker' as const,
                  label: 'Proker',
                  count: notifications.filter((n) => n.category === 'proker').length,
                },
              ].map((chip) => {
                const active = notifFilter === chip.id;
                return (
                  <TouchableOpacity
                    key={chip.id}
                    style={[
                      styles.notifFilterChip,
                      active && styles.notifFilterChipActive,
                    ]}
                    onPress={() => setNotifFilter(chip.id)}
                  >
                    <Text
                      style={[
                        styles.notifFilterText,
                        active && styles.notifFilterTextActive,
                      ]}
                    >
                      {chip.label} ({chip.count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm, paddingBottom: 16 }}
            >
              {filteredNotifications.length === 0 ? (
                <View style={styles.notifEmptyWrap}>
                  <Ionicons
                    name="notifications-off-outline"
                    size={36}
                    color={colors.textMuted}
                  />
                  <Text style={styles.notifEmptyTitle}>Tidak Ada Notifikasi</Text>
                  <Text style={styles.notifEmptySub}>
                    {notifFilter === 'semua'
                      ? 'Semua jadwal rapat, tindak lanjut, dan program kerja sudah selesai.'
                      : 'Tidak ada item aktif pada kategori ini.'}
                  </Text>
                </View>
              ) : (
                filteredNotifications.map((item) => {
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
  notifFilterRow: {
    gap: 6,
    paddingBottom: spacing.sm,
  },
  notifFilterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  notifFilterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  notifFilterText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  notifFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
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
  mobileCardsWrap: {
    gap: spacing.md,
  },
  categoryStrip: {
    gap: spacing.sm,
    paddingVertical: 2,
    paddingRight: spacing.sm,
  },
  categoryStripExtended: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingVertical: 2,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    backgroundColor: colors.surface,
    paddingVertical: 4,
    paddingLeft: 5,
    paddingRight: 15,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  categoryPillIconOnly: {
    width: 44,
    height: 44,
    paddingLeft: 0,
    paddingRight: 0,
    paddingVertical: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPillText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
  },
  colorCardList: {
    gap: spacing.sm + 2,
  },
  colorBentoContainer: {
    gap: spacing.sm,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  colorCard: {
    borderRadius: 20,
    padding: 18,
    minHeight: 148,
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.13,
    shadowRadius: 12,
    elevation: 4,
  },
  colorCardBentoHalf: {
    flex: 1,
    minHeight: 112,
    padding: 13,
    borderRadius: 18,
  },
  colorCardNarrow30: {
    flex: 3,
    minHeight: 108,
    padding: 11,
    borderRadius: 18,
  },
  colorCardWide70: {
    flex: 7,
    minHeight: 108,
    padding: 13,
    borderRadius: 18,
  },
  colorCardBentoBanner: {
    width: '100%',
    minHeight: 74,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 18,
    justifyContent: 'center',
  },
  colorCardBatikBg: {
    position: 'absolute',
    right: -12,
    bottom: -6,
    width: '78%',
    height: '115%',
  },
  colorCardBatikNarrow: {
    right: -20,
    width: '140%',
    height: '115%',
  },
  bannerInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    zIndex: 1,
  },
  narrowInner: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 1,
  },
  colorCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 1,
  },
  colorCardKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  colorCardKickerHalf: {
    fontSize: 9,
    letterSpacing: 0.6,
    flexShrink: 1,
    marginRight: 4,
  },
  colorCardTitle: {
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 27,
    marginTop: 4,
    marginBottom: 12,
    zIndex: 1,
  },
  colorCardTitleHalf: {
    fontSize: 15.5,
    lineHeight: 19.5,
    marginTop: 4,
    marginBottom: 8,
  },
  colorCardTitleWide70: {
    fontSize: 16,
    lineHeight: 20,
    marginTop: 4,
    marginBottom: 8,
  },
  colorCardTitleNarrow: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 17,
    marginVertical: 4,
  },
  colorCardTitleBanner: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 19,
  },
  colorCardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 1,
  },
  colorCardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarCircleHalf: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  avatarCircleWide70: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  colorCardCount: {
    fontSize: 13,
    fontWeight: '800',
  },
  colorCardCountHalf: {
    fontSize: 11,
    flexShrink: 1,
  },
  colorCardCountNarrow: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  colorCardArrowBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  colorCardArrowBtnHalf: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorCardArrowBtnNarrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCardArrowBtnBanner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 2,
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
  desktopHeroRowStacked: {
    flexDirection: 'column',
    gap: spacing.md,
  },
  desktopSummaryPanel: {
    flex: 1,
    minWidth: 0,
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
    flexBasis: '46%',
    flexGrow: 1,
    minWidth: 110,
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
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  desktopBentoItem: {
    flex: 1,
    minWidth: 170,
  },
  desktopBentoItemHalf: {
    flexBasis: '46%',
    flexGrow: 1,
    minWidth: 180,
  },
  desktopModuleBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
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
