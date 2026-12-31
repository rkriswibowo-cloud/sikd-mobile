import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../core/components/AppHeader';
import { Card } from '../../core/components/Card';
import { KeyboardModalWrapper } from '../../core/components/KeyboardModalWrapper';
import { PaginationBar } from '../../core/components/PaginationBar';
import { useConfirm } from '../../core/confirmStore';
import type { ModuleScreenProps, ModuleSubMenu } from '../../core/moduleTypes';
import { colors, radius, spacing } from '../../core/theme';
import { useToast } from '../../core/toastStore';
import { useResponsive } from '../../core/useResponsive';
import { useMasterData } from './store';
import type { DosenItem, JabatanItem } from './types';

export const masterDataSubMenus: ModuleSubMenu[] = [
  { id: 'dosen', label: 'Data Dosen', icon: 'people-outline' },
  { id: 'jabatan', label: 'Jabatan', icon: 'briefcase-outline' },
];

const PAGE_SIZE = 5;

function getInitials(name: string): string {
  const clean = name.replace(/^(Prof\.|Dr\.|Drs\.|Ir\.|H\.|Hj\.)\s*/gi, '');
  const parts = clean.split(' ').filter(Boolean);
  if (parts.length === 0) return 'D';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function MasterDataScreen({
  initialSubMenuId,
  onNavigateBack,
}: ModuleScreenProps) {
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop, isWebTwoCol } = useResponsive();
  const {
    dosenList,
    jabatanList,
    isLoading,
    syncError,
    addDosen,
    updateDosen,
    deleteDosen,
    addJabatan,
    updateJabatan,
    deleteJabatan,
  } = useMasterData();

  const [activeTab, setActiveTab] = useState<'dosen' | 'jabatan'>(
    initialSubMenuId === 'jabatan' ? 'jabatan' : 'dosen'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterJabatan, setFilterJabatan] = useState<string>('Semua');
  const [page, setPage] = useState(1);

  // Modal Dosen
  const [dosenModalVisible, setDosenModalVisible] = useState(false);
  const [editingDosenId, setEditingDosenId] = useState<string | null>(null);
  const [dosenNama, setDosenNama] = useState('');
  const [dosenNidn, setDosenNidn] = useState('');
  const [dosenJabatan, setDosenJabatan] = useState('');
  const [dosenProdi, setDosenProdi] = useState('');
  const [jabatanDropdownOpen, setJabatanDropdownOpen] = useState(false);

  // Modal Jabatan
  const [jabatanModalVisible, setJabatanModalVisible] = useState(false);
  const [editingJabatanId, setEditingJabatanId] = useState<string | null>(null);
  const [jabatanNama, setJabatanNama] = useState('');

  const filteredDosen = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dosenList.filter((item) => {
      const matchJab =
        filterJabatan === 'Semua' ||
        item.jabatan.toLowerCase() === filterJabatan.toLowerCase();
      if (!matchJab) return false;
      if (!q) return true;
      return (
        item.nama.toLowerCase().includes(q) ||
        item.jabatan.toLowerCase().includes(q) ||
        (item.nidn ?? '').toLowerCase().includes(q) ||
        (item.prodi ?? '').toLowerCase().includes(q)
      );
    });
  }, [dosenList, searchQuery, filterJabatan]);

  const totalPages = Math.max(1, Math.ceil(filteredDosen.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedDosen = filteredDosen.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openCreateDosen = () => {
    setEditingDosenId(null);
    setDosenNama('');
    setDosenNidn('');
    setDosenJabatan(jabatanList[0]?.nama ?? 'Dosen Prodi');
    setDosenProdi('');
    setJabatanDropdownOpen(false);
    setDosenModalVisible(true);
  };

  const openEditDosen = (item: DosenItem) => {
    setEditingDosenId(item.id);
    setDosenNama(item.nama);
    setDosenNidn(item.nidn ?? '');
    setDosenJabatan(item.jabatan);
    setDosenProdi(item.prodi ?? '');
    setJabatanDropdownOpen(false);
    setDosenModalVisible(true);
  };

  const handleSaveDosen = () => {
    if (!dosenNama.trim()) {
      Alert.alert('Validasi', 'Nama dosen wajib diisi.');
      return;
    }
    const payload = {
      nama: dosenNama.trim(),
      nidn: dosenNidn.trim() || undefined,
      jabatan: dosenJabatan.trim() || 'Dosen Prodi',
      prodi: dosenProdi.trim() || undefined,
    };
    if (editingDosenId) {
      updateDosen(editingDosenId, payload);
      showToast('Data dosen diperbarui.', 'success');
    } else {
      addDosen(payload);
      showToast('Data dosen ditambahkan.', 'success');
    }
    setDosenModalVisible(false);
  };

  const confirmDeleteDosen = (item: DosenItem) => {
    confirm({
      title: 'Hapus Data Dosen?',
      message: `"${item.nama}" akan dihapus dari Master Data.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: () => {
        deleteDosen(item.id);
        showToast('Data dosen dihapus.', 'info');
      },
    });
  };

  const openCreateJabatan = () => {
    setEditingJabatanId(null);
    setJabatanNama('');
    setJabatanModalVisible(true);
  };

  const openEditJabatan = (item: JabatanItem) => {
    setEditingJabatanId(item.id);
    setJabatanNama(item.nama);
    setJabatanModalVisible(true);
  };

  const handleSaveJabatan = () => {
    if (!jabatanNama.trim()) {
      Alert.alert('Validasi', 'Nama jabatan wajib diisi.');
      return;
    }
    if (editingJabatanId) {
      updateJabatan(editingJabatanId, jabatanNama.trim());
      showToast('Jabatan diperbarui.', 'success');
    } else {
      addJabatan(jabatanNama.trim());
      showToast('Jabatan ditambahkan.', 'success');
    }
    setJabatanModalVisible(false);
  };

  const confirmDeleteJabatan = (item: JabatanItem) => {
    confirm({
      title: 'Hapus Jabatan?',
      message: `Jabatan "${item.nama}" akan dihapus dari daftar pilihan.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: () => {
        deleteJabatan(item.id);
        showToast('Jabatan dihapus.', 'info');
      },
    });
  };

  const renderTabButtons = (compact?: boolean) =>
    masterDataSubMenus.map((tab) => {
      const active = activeTab === tab.id;
      return (
        <TouchableOpacity
          key={tab.id}
          onPress={() => {
            setActiveTab(tab.id as 'dosen' | 'jabatan');
            setPage(1);
          }}
          style={[
            styles.tabItem,
            compact && styles.tabItemDesktop,
            active && styles.tabItemActive,
          ]}
        >
          <Ionicons
            name={tab.icon}
            size={16}
            color={active ? '#fff' : colors.textSecondary}
          />
          <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
            {tab.label}
          </Text>
        </TouchableOpacity>
      );
    });

  return (
    <View style={styles.container}>
      <AppHeader
        title="Master Data"
        subtitle="Data Dosen & Daftar Jabatan"
        onBack={onNavigateBack}
        rightAction={
          isWebDesktop ? (
            <View style={styles.tabBarDesktop}>{renderTabButtons(true)}</View>
          ) : undefined
        }
      />

      {syncError ? (
        <View style={styles.errorBanner}>
          <Ionicons name="warning-outline" size={16} color={colors.danger} />
          <Text style={styles.errorText} numberOfLines={2}>
            Firestore Error: {syncError}
          </Text>
        </View>
      ) : null}

      {!isWebDesktop ? (
        <View style={styles.tabBarWrapper}>
          <View style={styles.tabBar}>{renderTabButtons(false)}</View>
        </View>
      ) : null}

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Memuat master data...</Text>
        </View>
      ) : activeTab === 'dosen' ? (
        <ScrollView contentContainerStyle={styles.content}>
          {/* Summary + CTA */}
          <View style={styles.topActionRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Daftar Dosen</Text>
              <Text style={styles.sectionSub}>
                {dosenList.length} dosen terdaftar di Master Data
              </Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={openCreateDosen}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Tambah Dosen</Text>
            </TouchableOpacity>
          </View>

          {/* Search */}
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              placeholder="Cari nama dosen, NIDN, jabatan, atau prodi..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={(txt) => {
                setSearchQuery(txt);
                setPage(1);
              }}
              style={styles.searchInput}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Filter Jabatan */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPills}
          >
            {['Semua', ...jabatanList.map((j) => j.nama)].map((jab) => {
              const active = filterJabatan === jab;
              return (
                <TouchableOpacity
                  key={jab}
                  onPress={() => {
                    setFilterJabatan(jab);
                    setPage(1);
                  }}
                  style={[styles.pill, active && styles.pillActive]}
                >
                  <Text
                    style={[styles.pillText, active && styles.pillTextActive]}
                  >
                    {jab}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* List Dosen */}
          {paginatedDosen.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons
                name="people-outline"
                size={36}
                color={colors.textMuted}
              />
              <Text style={styles.emptyTitle}>
                {dosenList.length === 0
                  ? 'Belum Ada Data Dosen'
                  : 'Data Tidak Ditemukan'}
              </Text>
              <Text style={styles.emptySub}>
                {dosenList.length === 0
                  ? 'Ketuk "Tambah Dosen" untuk mulai mengisi Master Data agar bisa dipilih di Daftar Hadir Rapat.'
                  : 'Coba ubah kata kunci pencarian atau filter jabatan.'}
              </Text>
            </Card>
          ) : (
            <View style={isWebDesktop ? styles.webGrid : styles.listCol}>
              {paginatedDosen.map((item) => (
                <Card
                  key={item.id}
                  style={
                    isWebDesktop
                      ? {
                          ...styles.dosenCard,
                          width: isWebTwoCol ? '48.5%' : '100%',
                          flexGrow: 1,
                        }
                      : styles.dosenCard
                  }
                >
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>
                      {getInitials(item.nama)}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.itemTitle}>{item.nama}</Text>
                    <View style={styles.badgeRow}>
                      <View style={styles.jabBadge}>
                        <Text style={styles.jabBadgeText}>{item.jabatan}</Text>
                      </View>
                      {item.prodi ? (
                        <Text style={styles.itemMeta} numberOfLines={1}>
                          {item.prodi}
                        </Text>
                      ) : null}
                    </View>
                    {item.nidn ? (
                      <Text style={styles.itemMeta}>NIDN: {item.nidn}</Text>
                    ) : null}
                  </View>
                  <View style={styles.actionIcons}>
                    <TouchableOpacity
                      onPress={() => openEditDosen(item)}
                      style={styles.iconBtn}
                      accessibilityLabel="Edit dosen"
                    >
                      <Ionicons
                        name="create-outline"
                        size={18}
                        color={colors.primary}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => confirmDeleteDosen(item)}
                      style={styles.iconBtn}
                      accessibilityLabel="Hapus dosen"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={colors.danger}
                      />
                    </TouchableOpacity>
                  </View>
                </Card>
              ))}
            </View>
          )}

          {filteredDosen.length > 0 ? (
            <PaginationBar
              currentPage={safePage}
              totalItems={filteredDosen.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          ) : null}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.topActionRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Daftar Jabatan</Text>
              <Text style={styles.sectionSub}>
                Dekan, Kaprodi, Sekprodi, Dosen Prodi, atau tambahkan jabatan
                lainnya
              </Text>
            </View>
            <TouchableOpacity style={styles.addBtn} onPress={openCreateJabatan}>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Tambah</Text>
            </TouchableOpacity>
          </View>

          <View style={isWebDesktop ? styles.webGrid : styles.listCol}>
            {jabatanList.map((item) => (
              <Card
                key={item.id}
                style={
                  isWebDesktop
                    ? {
                        ...styles.jabCard,
                        width: isWebTwoCol ? '48.5%' : '100%',
                        flexGrow: 1,
                      }
                    : styles.jabCard
                }
              >
                <View style={styles.jabIconWrap}>
                  <Ionicons
                    name="briefcase-outline"
                    size={18}
                    color={colors.primary}
                  />
                </View>
                <Text style={[styles.itemTitle, { flex: 1 }]}>{item.nama}</Text>
                <View style={styles.actionIcons}>
                  <TouchableOpacity
                    onPress={() => openEditJabatan(item)}
                    style={styles.iconBtn}
                    accessibilityLabel="Edit jabatan"
                  >
                    <Ionicons
                      name="create-outline"
                      size={18}
                      color={colors.primary}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => confirmDeleteJabatan(item)}
                    style={styles.iconBtn}
                    accessibilityLabel="Hapus jabatan"
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Modal Tambah / Edit Dosen */}
      <Modal
        visible={dosenModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setDosenModalVisible(false)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingDosenId ? 'Edit Data Dosen' : 'Tambah Data Dosen'}
              </Text>
              <TouchableOpacity onPress={() => setDosenModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nama Lengkap & Gelar *</Text>
                <TextInput
                  placeholder="Contoh: Dr. Budi Santoso, M.Kom."
                  placeholderTextColor={colors.textMuted}
                  value={dosenNama}
                  onChangeText={setDosenNama}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>NIDN / NUPTK (opsional)</Text>
                <TextInput
                  placeholder="Contoh: 0712038901"
                  placeholderTextColor={colors.textMuted}
                  value={dosenNidn}
                  onChangeText={setDosenNidn}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Jabatan *</Text>
                <TouchableOpacity
                  style={styles.dropdownTrigger}
                  onPress={() => setJabatanDropdownOpen((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.dropdownTriggerText}>
                    {dosenJabatan || 'Pilih Jabatan'}
                  </Text>
                  <Ionicons
                    name={jabatanDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
                {jabatanDropdownOpen ? (
                  <View style={styles.dropdownPanel}>
                    {jabatanList.map((jab, idx) => {
                      const active = dosenJabatan === jab.nama;
                      return (
                        <TouchableOpacity
                          key={jab.id}
                          style={[
                            styles.dropdownOption,
                            idx < jabatanList.length - 1 &&
                              styles.dropdownBorder,
                            active && styles.dropdownOptionActive,
                          ]}
                          onPress={() => {
                            setDosenJabatan(jab.nama);
                            setJabatanDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownOptionText,
                              active && styles.dropdownOptionTextActive,
                            ]}
                          >
                            {jab.nama}
                          </Text>
                          {active ? (
                            <Ionicons
                              name="checkmark-circle"
                              size={18}
                              color={colors.primary}
                            />
                          ) : null}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Program Studi / Unit</Text>
                <TextInput
                  placeholder="Contoh: Sistem Informasi / FTB"
                  placeholderTextColor={colors.textMuted}
                  value={dosenProdi}
                  onChangeText={setDosenProdi}
                  style={styles.input}
                />
              </View>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveDosen}
              >
                <Text style={styles.saveBtnText}>
                  {editingDosenId ? 'Simpan Perubahan' : 'Simpan Data Dosen'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>

      {/* Modal Tambah / Edit Jabatan */}
      <Modal
        visible={jabatanModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setJabatanModalVisible(false)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingJabatanId ? 'Edit Jabatan' : 'Tambah Jabatan Baru'}
              </Text>
              <TouchableOpacity onPress={() => setJabatanModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.formGap}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Nama Jabatan *</Text>
                <TextInput
                  placeholder="Contoh: Wakil Dekan, Kabag TU, Tendik"
                  placeholderTextColor={colors.textMuted}
                  value={jabatanNama}
                  onChangeText={setJabatanNama}
                  style={styles.input}
                />
              </View>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSaveJabatan}
              >
                <Text style={styles.saveBtnText}>
                  {editingJabatanId ? 'Simpan Perubahan' : 'Tambahkan Jabatan'}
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
  container: { flex: 1, backgroundColor: colors.background },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.danger,
  },
  tabBarWrapper: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  tabBarDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },
  tabItemDesktop: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  tabItemActive: { backgroundColor: colors.primary },
  tabLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  tabLabelActive: { color: '#fff' },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: { fontSize: 13, color: colors.textSecondary },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 36 },
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.primary },
  sectionSub: { fontSize: 12, color: colors.textSecondary, marginTop: 1 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radius.sm,
  },
  addBtnText: { color: '#fff', fontSize: 12.5, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: 2,
  },
  filterPills: { gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  pillTextActive: { color: '#fff' },
  listCol: { gap: spacing.sm },
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dosenCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  jabCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: colors.primary },
  jabIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  jabBadge: {
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  jabBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.secondary,
  },
  itemMeta: { fontSize: 11.5, color: colors.textSecondary },
  actionIcons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 4 },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  emptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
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
    maxHeight: '86%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.primary },
  formGap: { gap: spacing.md, paddingBottom: 16 },
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 13.5,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    backgroundColor: colors.background,
  },
  dropdownTriggerText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  dropdownPanel: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  dropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  dropdownBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dropdownOptionActive: {
    backgroundColor: colors.primaryLight,
  },
  dropdownOptionText: {
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  dropdownOptionTextActive: {
    fontWeight: '700',
    color: colors.primary,
  },
  saveBtn: {
    backgroundColor: colors.secondary,
    paddingVertical: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
