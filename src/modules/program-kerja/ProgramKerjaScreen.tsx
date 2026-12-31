import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { Card } from '../../core/components/Card';
import { KeyboardModalWrapper } from '../../core/components/KeyboardModalWrapper';
import { PaginationBar } from '../../core/components/PaginationBar';
import { StatusBadge, type BadgeTone } from '../../core/components/StatusBadge';
import { useConfirm } from '../../core/confirmStore';
import type { ModuleScreenProps } from '../../core/moduleTypes';
import { colors, radius, spacing } from '../../core/theme';
import { useToast } from '../../core/toastStore';
import { useResponsive } from '../../core/useResponsive';
import { useProgramKerja } from './store';
import {
  BULAN_OPTIONS,
  STATUS_OPTIONS,
  formatRupiah,
  getRealisasiItem,
  type JenisAnggaran,
  type ProgramKerjaItem,
  type ProgramKerjaStatus,
} from './types';

const statusTone: Record<ProgramKerjaStatus, BadgeTone> = {
  Selesai: 'success',
  Berjalan: 'warning',
  'Tidak Selesai': 'danger',
};

const filterOptions: Array<'Semua' | ProgramKerjaStatus> = [
  'Semua',
  'Berjalan',
  'Selesai',
  'Tidak Selesai',
];

function ProgramKerjaContent({ onNavigateBack }: ModuleScreenProps) {
  const { items, isLoading, syncError, addItem, updateItem, deleteItem, updateStatus } =
    useProgramKerja();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const { isWebDesktop, isWebTwoCol } = useResponsive();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | ProgramKerjaStatus>(
    'Semua'
  );

  // Modal Create / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [unit, setUnit] = useState('Dekan FTB');
  const [namaProgram, setNamaProgram] = useState('');
  const [jenisAnggaran, setJenisAnggaran] = useState<JenisAnggaran>('OPEX');
  const [bulan, setBulan] = useState<string>('September');
  const [anggaranText, setAnggaranText] = useState('');
  const [realisasiText, setRealisasiText] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [status, setStatus] = useState<ProgramKerjaStatus>('Berjalan');

  const stats = useMemo(() => {
    const total = items.length;
    const selesai = items.filter((i) => i.status === 'Selesai').length;
    const berjalan = items.filter((i) => i.status === 'Berjalan').length;
    const tidakSelesai = items.filter((i) => i.status === 'Tidak Selesai').length;
    const totalAnggaran = items.reduce((sum, i) => sum + (i.anggaran || 0), 0);
    const anggaranTerserap = items.reduce(
      (sum, i) => sum + getRealisasiItem(i),
      0
    );
    const sisaAnggaran = Math.max(0, totalAnggaran - anggaranTerserap);
    const pelaksanaanPct = total > 0 ? Math.round((selesai / total) * 100) : 0;
    const serapanPct =
      totalAnggaran > 0
        ? Math.min(100, Math.round((anggaranTerserap / totalAnggaran) * 100))
        : 0;
    return {
      total,
      selesai,
      berjalan,
      tidakSelesai,
      totalAnggaran,
      anggaranTerserap,
      sisaAnggaran,
      pelaksanaanPct,
      serapanPct,
    };
  }, [items]);

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchStatus =
        statusFilter === 'Semua' || item.status === statusFilter;
      const matchQuery =
        !q ||
        item.namaProgram.toLowerCase().includes(q) ||
        item.unit.toLowerCase().includes(q) ||
        item.bulan.toLowerCase().includes(q) ||
        item.keterangan.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [items, searchQuery, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const openCreateModal = () => {
    setEditingId(null);
    setUnit('Dekan FTB');
    setNamaProgram('');
    setJenisAnggaran('OPEX');
    setBulan('September');
    setAnggaranText('');
    setRealisasiText('');
    setKeterangan('');
    setStatus('Berjalan');
    setModalVisible(true);
  };

  const openEditModal = (item: ProgramKerjaItem) => {
    setEditingId(item.id);
    setUnit(item.unit);
    setNamaProgram(item.namaProgram);
    setJenisAnggaran(item.jenisAnggaran);
    setBulan(item.bulan);
    setAnggaranText(item.anggaran > 0 ? String(item.anggaran) : '');
    const currentRealisasi = getRealisasiItem(item);
    setRealisasiText(currentRealisasi > 0 ? String(currentRealisasi) : '');
    setKeterangan(item.keterangan);
    setStatus(item.status);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!namaProgram.trim()) {
      showToast('Nama program kerja wajib diisi.', 'error');
      return;
    }

    const numericAnggaran = Number(anggaranText.replace(/[^0-9]/g, '')) || 0;
    const numericRealisasi = Number(realisasiText.replace(/[^0-9]/g, '')) || 0;
    const payload = {
      unit: unit.trim() || 'Dekan FTB',
      namaProgram: namaProgram.trim(),
      jenisAnggaran,
      bulan,
      anggaran: numericAnggaran,
      realisasiAnggaran: numericRealisasi,
      keterangan: keterangan.trim(),
      status,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateItem(editingId, payload);
        showToast('Program kerja berhasil diperbarui.', 'success');
      } else {
        await addItem(payload);
        showToast('Program kerja baru berhasil ditambahkan.', 'success');
      }
      setModalVisible(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal menyimpan data program kerja.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: ProgramKerjaItem) => {
    confirm({
      title: 'Hapus Program Kerja?',
      message: `Program "${item.namaProgram}" (${item.bulan}) akan dihapus permanen.`,
      confirmLabel: 'Ya, Hapus',
      cancelLabel: 'Batal',
      tone: 'danger',
      icon: 'trash-outline',
      onConfirm: async () => {
        try {
          await deleteItem(item.id);
          showToast('Program kerja berhasil dihapus.', 'success');
        } catch {
          showToast('Gagal menghapus program kerja.', 'error');
        }
      },
    });
  };

  const handleQuickStatus = async (
    item: ProgramKerjaItem,
    nextStatus: ProgramKerjaStatus
  ) => {
    if (item.status === nextStatus) return;
    try {
      await updateStatus(item.id, nextStatus);
      showToast(`Status diubah menjadi "${nextStatus}".`, 'success');
    } catch {
      showToast('Gagal memperbarui status.', 'error');
    }
  };

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={onNavigateBack}
          style={styles.backBtn}
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Program Kerja</Text>
          <Text style={styles.headerSubtitle}>
            Monitoring & realisasi program kerja fakultas
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={openCreateModal}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Tambah</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {syncError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="warning-outline" size={16} color={colors.danger} />
            <Text style={styles.errorBannerText}>{syncError}</Text>
          </View>
        ) : null}

        {/* Summary Metrics */}
        <View
          style={[
            styles.statsGrid,
            isWebDesktop && { flexWrap: 'nowrap' },
          ]}
        >
          <View style={[styles.statCard, { borderLeftColor: colors.primary }]}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Program</Text>
          </View>
          <View style={[styles.statCard, { borderLeftColor: colors.success }]}>
            <Text style={[styles.statValue, { color: colors.success }]}>
              {stats.selesai}
            </Text>
            <Text style={styles.statLabel}>Selesai</Text>
          </View>
          <View style={[styles.statCard, { borderLeftColor: colors.warning }]}>
            <Text style={[styles.statValue, { color: colors.warning }]}>
              {stats.berjalan}
            </Text>
            <Text style={styles.statLabel}>Berjalan</Text>
          </View>
          <View style={[styles.statCard, { borderLeftColor: colors.danger }]}>
            <Text style={[styles.statValue, { color: colors.danger }]}>
              {stats.tidakSelesai}
            </Text>
            <Text style={styles.statLabel}>Tidak Selesai</Text>
          </View>
        </View>

        {/* Total Anggaran Banner */}
        <View style={styles.budgetBanner}>
          <View style={styles.budgetIconWrap}>
            <Ionicons name="wallet-outline" size={20} color={colors.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.budgetLabel}>Total Anggaran Program Kerja</Text>
            <Text style={styles.budgetValue}>
              {formatRupiah(stats.totalAnggaran)}
            </Text>
          </View>
          <View style={styles.opexPill}>
            <Text style={styles.opexPillText}>OPEX</Text>
          </View>
        </View>

        {/* Mobile Progress Bars: Pelaksanaan & Serapan Anggaran */}
        {!isWebDesktop ? (
          <Card style={styles.progressCard}>
            <View style={styles.progressBlock}>
              <View style={styles.progressHeaderRow}>
                <View style={styles.progressLabelRow}>
                  <Ionicons
                    name="checkmark-done-circle-outline"
                    size={16}
                    color={colors.success}
                  />
                  <Text style={styles.progressTitle}>
                    Progress Pelaksanaan
                  </Text>
                </View>
                <Text style={[styles.progressPct, { color: colors.success }]}>
                  {stats.pelaksanaanPct}%
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${stats.pelaksanaanPct}%`,
                      backgroundColor: colors.success,
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressSub}>
                {stats.selesai} dari {stats.total} program selesai
                {stats.berjalan > 0 ? ` • ${stats.berjalan} berjalan` : ''}
              </Text>
            </View>

            <View style={styles.progressDivider} />

            <View style={styles.progressBlock}>
              <View style={styles.progressHeaderRow}>
                <View style={styles.progressLabelRow}>
                  <Ionicons
                    name="wallet-outline"
                    size={16}
                    color={colors.secondary}
                  />
                  <Text style={styles.progressTitle}>Serapan Anggaran</Text>
                </View>
                <Text style={[styles.progressPct, { color: colors.secondary }]}>
                  {stats.serapanPct}%
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${stats.serapanPct}%`,
                      backgroundColor: colors.secondary,
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressSub}>
                {stats.anggaranTerserap > 0
                  ? formatRupiah(stats.anggaranTerserap)
                  : 'Rp 0'}{' '}
                dari{' '}
                {stats.totalAnggaran > 0
                  ? formatRupiah(stats.totalAnggaran)
                  : 'Rp 0'}
                {stats.totalAnggaran > 0
                  ? ` • Sisa: ${stats.sisaAnggaran > 0 ? formatRupiah(stats.sisaAnggaran) : 'Rp 0'}`
                  : ''}
              </Text>
            </View>
          </Card>
        ) : null}

        {/* Search & Status Filters */}
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari program, bulan, atau keterangan..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filterOptions.map((opt) => {
            const active = statusFilter === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setStatusFilter(opt)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* List */}
        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Memuat data Program Kerja...</Text>
          </View>
        ) : filtered.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons
              name="briefcase-outline"
              size={38}
              color={colors.textMuted}
            />
            <Text style={styles.emptyTitle}>Tidak Ada Program Kerja</Text>
            <Text style={styles.emptySub}>
              {items.length === 0
                ? 'Klik tombol + Tambah untuk menambahkan program kerja baru.'
                : 'Tidak ada data yang cocok dengan filter atau pencarian Anda.'}
            </Text>
          </Card>
        ) : (
          <View style={isWebDesktop ? styles.webCardsGrid : styles.cardsCol}>
            {paginatedItems.map((item) => (
              <Card
                key={item.id}
                style={
                  isWebDesktop
                    ? {
                        ...styles.itemCard,
                        width: isWebTwoCol ? '48.5%' : '100%',
                        flexGrow: 1,
                      }
                    : styles.itemCard
                }
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.cardBadges}>
                    {item.nomorUrut ? (
                      <View style={styles.numBadge}>
                        <Text style={styles.numBadgeText}>#{item.nomorUrut}</Text>
                      </View>
                    ) : null}
                    <View style={styles.unitBadge}>
                      <Text style={styles.unitBadgeText}>{item.unit}</Text>
                    </View>
                    <View style={styles.jenisBadge}>
                      <Text style={styles.jenisBadgeText}>
                        {item.jenisAnggaran}
                      </Text>
                    </View>
                  </View>
                  <StatusBadge
                    label={item.status}
                    tone={statusTone[item.status]}
                  />
                </View>

                <Text style={styles.programTitle}>{item.namaProgram}</Text>

                <View style={styles.metaGrid}>
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color={colors.primaryMuted}
                    />
                    <Text style={styles.metaText}>{item.bulan}</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Ionicons
                      name="cash-outline"
                      size={14}
                      color={colors.secondary}
                    />
                    <Text style={[styles.metaText, styles.metaAmount]}>
                      {formatRupiah(item.anggaran)}
                    </Text>
                  </View>
                </View>

                {item.anggaran > 0 ? (() => {
                  const realisasi = getRealisasiItem(item);
                  const pct = Math.min(
                    100,
                    Math.round((realisasi / item.anggaran) * 100)
                  );
                  const barColor =
                    pct >= 100
                      ? colors.success
                      : pct > 0
                        ? colors.secondary
                        : colors.textMuted;
                  return (
                    <View style={styles.cardRealisasiWrap}>
                      <View style={styles.cardRealisasiHeader}>
                        <Text style={styles.cardRealisasiLabel}>
                          Realisasi:{' '}
                          <Text style={styles.cardRealisasiValue}>
                            {realisasi > 0 ? formatRupiah(realisasi) : 'Rp 0'}
                          </Text>
                        </Text>
                        <Text
                          style={[styles.cardRealisasiPct, { color: barColor }]}
                        >
                          {pct}%
                        </Text>
                      </View>
                      <View style={styles.cardRealisasiTrack}>
                        <View
                          style={[
                            styles.cardRealisasiFill,
                            { width: `${pct}%`, backgroundColor: barColor },
                          ]}
                        />
                      </View>
                    </View>
                  );
                })() : null}

                {item.keterangan ? (
                  <View style={styles.ketBox}>
                    <Text style={styles.ketText}>{item.keterangan}</Text>
                  </View>
                ) : null}

                {/* Quick Status Switcher */}
                <View style={styles.statusSwitchRow}>
                  {STATUS_OPTIONS.map((st) => {
                    const active = item.status === st;
                    const activeBg =
                      st === 'Selesai'
                        ? colors.success
                        : st === 'Tidak Selesai'
                          ? colors.danger
                          : colors.warning;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[
                          styles.statusQuickBtn,
                          active && {
                            backgroundColor: activeBg,
                            borderColor: activeBg,
                          },
                        ]}
                        onPress={() => handleQuickStatus(item, st)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.statusQuickText,
                            active && { color: '#FFFFFF' },
                          ]}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Edit / Delete Actions */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons
                      name="create-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text style={styles.actionBtnText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.actionBtnDanger]}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={colors.danger}
                    />
                    <Text style={[styles.actionBtnText, { color: colors.danger }]}>
                      Hapus
                    </Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}
        {!isLoading && filtered.length > 0 ? (
          <PaginationBar
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        ) : null}
      </ScrollView>

      {/* Modal Tambah / Edit Program Kerja */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardModalWrapper style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              Platform.OS === 'web' && {
                maxWidth: 540,
                alignSelf: 'center',
                width: '100%',
                borderRadius: radius.lg,
                marginVertical: 'auto',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Program Kerja' : 'Tambah Program Kerja'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.formGap}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.fieldLabel}>Unit / PIC</Text>
              <TextInput
                value={unit}
                onChangeText={setUnit}
                placeholder="Contoh: Dekan FTB"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Nama Program / Kegiatan *</Text>
              <TextInput
                value={namaProgram}
                onChangeText={setNamaProgram}
                placeholder="Contoh: Rapat Tinjauan Manajemen"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, styles.textArea]}
                multiline
              />

              <Text style={styles.fieldLabel}>Jenis Anggaran</Text>
              <View style={styles.choiceRow}>
                {(['OPEX', 'CAPEX'] as JenisAnggaran[]).map((j) => {
                  const active = jenisAnggaran === j;
                  return (
                    <TouchableOpacity
                      key={j}
                      style={[styles.choiceBtn, active && styles.choiceBtnActive]}
                      onPress={() => setJenisAnggaran(j)}
                    >
                      <Text
                        style={[
                          styles.choiceBtnText,
                          active && styles.choiceBtnTextActive,
                        ]}
                      >
                        {j}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Bulan Pelaksanaan</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.choiceRow}
              >
                {BULAN_OPTIONS.map((b) => {
                  const active = bulan === b;
                  return (
                    <TouchableOpacity
                      key={b}
                      style={[styles.choiceBtn, active && styles.choiceBtnActive]}
                      onPress={() => setBulan(b)}
                    >
                      <Text
                        style={[
                          styles.choiceBtnText,
                          active && styles.choiceBtnTextActive,
                        ]}
                      >
                        {b}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.fieldLabel}>Anggaran (Rp)</Text>
              <TextInput
                value={anggaranText}
                onChangeText={setAnggaranText}
                placeholder="Kosongkan atau 0 jika tanpa anggaran"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                style={styles.input}
              />

              {(() => {
                const pagu = Number(anggaranText.replace(/[^0-9]/g, '')) || 0;
                const real = Number(realisasiText.replace(/[^0-9]/g, '')) || 0;
                const pct =
                  pagu > 0 ? Math.min(100, Math.round((real / pagu) * 100)) : 0;
                const sisa = Math.max(0, pagu - real);
                return (
                  <View style={{ gap: 6 }}>
                    <View style={styles.realisasiHeaderRow}>
                      <Text style={styles.fieldLabel}>
                        Realisasi Anggaran (Rp)
                      </Text>
                      {pagu > 0 ? (
                        <View style={styles.presetRow}>
                          {[0, 50, 100].map((p) => (
                            <TouchableOpacity
                              key={p}
                              style={styles.presetChip}
                              onPress={() =>
                                setRealisasiText(
                                  p === 0
                                    ? '0'
                                    : String(Math.round((pagu * p) / 100))
                                )
                              }
                            >
                              <Text style={styles.presetChipText}>{p}%</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      ) : null}
                    </View>
                    <TextInput
                      value={realisasiText}
                      onChangeText={setRealisasiText}
                      placeholder="Jumlah anggaran yang sudah terserap"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="numeric"
                      style={styles.input}
                    />
                    {pagu > 0 ? (
                      <Text style={styles.realisasiHint}>
                        Serapan: {pct}% • Sisa:{' '}
                        {sisa > 0 ? formatRupiah(sisa) : 'Rp 0'}
                      </Text>
                    ) : null}
                  </View>
                );
              })()}

              <Text style={styles.fieldLabel}>Keterangan / Rincian</Text>
              <TextInput
                value={keterangan}
                onChangeText={setKeterangan}
                placeholder="Contoh: 10 dosen x Rp 20.000"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Status Program</Text>
              <View style={styles.choiceRow}>
                {STATUS_OPTIONS.map((st) => {
                  const active = status === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[styles.choiceBtn, active && styles.choiceBtnActive]}
                      onPress={() => setStatus(st)}
                    >
                      <Text
                        style={[
                          styles.choiceBtnText,
                          active && styles.choiceBtnTextActive,
                        ]}
                      >
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                )}
                <Text style={styles.saveBtnText}>
                  {saving
                    ? 'Menyimpan...'
                    : editingId
                      ? 'Simpan Perubahan'
                      : 'Simpan Program Kerja'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardModalWrapper>
      </Modal>
    </View>
  );
}

export function ProgramKerjaScreen(props: ModuleScreenProps) {
  return <ProgramKerjaContent {...props} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: 36,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.dangerBg,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  errorBannerText: { fontSize: 12, color: colors.danger, flex: 1 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  budgetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  budgetIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetLabel: {
    fontSize: 11,
    color: '#CBD5E1',
  },
  budgetValue: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  opexPill: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  opexPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  progressCard: {
    gap: spacing.md,
  },
  progressBlock: {
    gap: 6,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  progressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  progressPct: {
    fontSize: 15,
    fontWeight: '800',
  },
  progressTrack: {
    height: 9,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  progressSub: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  progressDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
  cardRealisasiWrap: {
    gap: 4,
    paddingTop: 2,
  },
  cardRealisasiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  cardRealisasiLabel: {
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  cardRealisasiValue: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardRealisasiPct: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  cardRealisasiTrack: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardRealisasiFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  realisasiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  presetChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  realisasiHint: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  filterRow: { gap: spacing.xs },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: spacing.sm,
  },
  loadingText: { fontSize: 13, color: colors.textSecondary },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.xs,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  emptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardsCol: { gap: spacing.md },
  webCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  itemCard: { gap: spacing.sm },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  cardBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  numBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  numBadgeText: { fontSize: 10, fontWeight: '800', color: '#FFFFFF' },
  unitBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  unitBadgeText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  jenisBadge: {
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  jenisBadgeText: { fontSize: 10, fontWeight: '700', color: colors.secondary },
  programTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 21,
  },
  metaGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  metaAmount: { color: colors.primary, fontWeight: '800' },
  ketBox: {
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  ketText: { fontSize: 12, color: colors.textSecondary },
  statusSwitchRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  statusQuickBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  statusQuickText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
  },
  actionBtnDanger: {
    backgroundColor: colors.dangerBg,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 22, 51, 0.55)',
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
  modalTitle: { fontSize: 17, fontWeight: '800', color: colors.textPrimary },
  formGap: { gap: spacing.xs, paddingBottom: 24 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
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
  textArea: { minHeight: 68, textAlignVertical: 'top' },
  choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  choiceBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  choiceBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  choiceBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  choiceBtnTextActive: {
    color: '#FFFFFF',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.sm,
    marginTop: spacing.md,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
