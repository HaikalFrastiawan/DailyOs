// src/app/(tabs)/finance.tsx
import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
  Keyboard,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { apiRequest } from '../../services/api';
import SwipeableRow from '../../components/SwipeableRow';

interface Transaction {
  id: number;
  title?: string;
  description?: string;
  note?: string;
  notes?: string;
  judul?: string;
  keterangan?: string;
  memo?: string;
  label?: string;
  name?: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  category?: string;
  date?: string;
}

const EXPENSE_CATEGORIES = ['Makan', 'Transport', 'Tagihan', 'Belanja', 'Kesehatan', 'Lainnya'];
const INCOME_CATEGORIES = ['Gaji', 'Bonus', 'Freelance', 'Usaha', 'Investasi', 'Lainnya'];
const FILTER_CATEGORIES = [
  'Semua',
  ...Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])),
];

const BUDGET_STORAGE_KEY = '@dailyos_category_budgets';

const CATEGORY_COLORS: Record<string, string> = {
  Makan: '#F97316',
  Transport: '#3B82F6',
  Tagihan: '#EF4444',
  Belanja: '#A855F7',
  Kesehatan: '#EC4899',
  Gaji: '#10B981',
  Bonus: '#14B8A6',
  Freelance: '#06B6D4',
  Usaha: '#0EA5E9',
  Investasi: '#6366F1',
  Lainnya: '#64748B',
};

function getTxTitle(t: Transaction): string {
  return (
    t.title ||
    t.description ||
    t.note ||
    t.notes ||
    t.judul ||
    t.keterangan ||
    t.memo ||
    t.label ||
    t.name ||
    'Tanpa Judul'
  );
}

function formatRupiah(num: number): string {
  return 'Rp' + Number(num || 0).toLocaleString('id-ID');
}

function formatInputRupiah(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export default function FinanceScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Budget Limit per Kategori (disimpan di AsyncStorage)
  const [budgets, setBudgets] = useState<Record<string, number>>({});
  const [budgetModalVisible, setBudgetModalVisible] = useState(false);
  const [budgetDrafts, setBudgetDrafts] = useState<Record<string, string>>({});

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Semua');

  // Modal Tambah / Edit Transaksi
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [category, setCategory] = useState('Makan');

  const activeCategories = type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: 'INCOME' | 'EXPENSE') => {
    setType(nextType);
    const list = nextType === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.includes(category)) {
      setCategory(list[0]);
    }
  };

  const loadBudgets = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
      if (raw) {
        setBudgets(JSON.parse(raw));
      }
    } catch (e) {
      console.log('Gagal memuat budget:', e);
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    try {
      const data = await apiRequest<Transaction[]>('/transactions');
      setTransactions(data);
    } catch (e) {
      console.log('Gagal memuat transaksi:', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
      loadBudgets();
    }, [loadTransactions, loadBudgets])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadTransactions(), loadBudgets()]);
    setRefreshing(false);
  };

  // Ringkasan Total
  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const balance = totalIncome - totalExpense;
  const totalFlow = totalIncome + totalExpense;
  const incomeRatio = totalFlow > 0 ? Math.round((totalIncome / totalFlow) * 100) : 50;

  // Analitik Pengeluaran per Kategori + Cek Budget Limit
  const expenseBreakdown = useMemo(() => {
    const grouped: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'EXPENSE')
      .forEach((t) => {
        const cat = t.category || 'Lainnya';
        grouped[cat] = (grouped[cat] || 0) + Number(t.amount || 0);
      });

    return Object.entries(grouped)
      .map(([cat, amount]) => {
        const limit = budgets[cat] || 0;
        const sharePercent = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
        const budgetPercent = limit > 0 ? Math.round((amount / limit) * 100) : 0;

        let barColor = CATEGORY_COLORS[cat] || '#64748B';
        if (limit > 0) {
          if (budgetPercent >= 100) barColor = '#EF4444'; // Merah: melebihi budget
          else if (budgetPercent >= 80) barColor = '#F59E0B'; // Kuning: mendekati batas
          else barColor = '#10B981'; // Hijau: aman
        }

        return {
          category: cat,
          amount,
          limit,
          sharePercent,
          budgetPercent,
          fillPercent: limit > 0 ? Math.min(budgetPercent, 100) : sharePercent,
          color: barColor,
          isOver: limit > 0 && budgetPercent >= 100,
          isNear: limit > 0 && budgetPercent >= 80 && budgetPercent < 100,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, totalExpense, budgets]);

  // Data setelah Search & Filter
  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const titleText = getTxTitle(item).toLowerCase();
      const catText = (item.category || 'Lainnya').toLowerCase();
      const q = searchQuery.trim().toLowerCase();

      const matchCat =
        selectedFilter === 'Semua' || (item.category || 'Lainnya') === selectedFilter;
      const matchSearch = !q || titleText.includes(q) || catText.includes(q);
      return matchCat && matchSearch;
    });
  }, [transactions, selectedFilter, searchQuery]);

  // Buka Modal Atur Budget
  const openBudgetModal = () => {
    const drafts: Record<string, string> = {};
    EXPENSE_CATEGORIES.forEach((cat) => {
      drafts[cat] = budgets[cat] ? Number(budgets[cat]).toLocaleString('id-ID') : '';
    });
    setBudgetDrafts(drafts);
    setBudgetModalVisible(true);
  };

  // Simpan Budget ke AsyncStorage
  const handleSaveBudgets = async () => {
    try {
      const parsed: Record<string, number> = {};
      EXPENSE_CATEGORIES.forEach((cat) => {
        const clean = Number((budgetDrafts[cat] || '').replace(/\D/g, ''));
        if (clean > 0) parsed[cat] = clean;
      });
      await AsyncStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(parsed));
      setBudgets(parsed);
      setBudgetModalVisible(false);
    } catch (e) {
      Alert.alert('Error', 'Gagal menyimpan batas anggaran.');
    }
  };

  // Export CSV
  const handleExportCSV = async () => {
    if (transactions.length === 0) {
      Alert.alert('Info', 'Belum ada transaksi untuk diekspor.');
      return;
    }

    try {
      const header = 'ID,Judul,Tipe,Kategori,Nominal,Tanggal\n';
      const rows = transactions
        .map((t) => {
          const safeTitle = String(getTxTitle(t)).replace(/"/g, '""');
          return `${t.id},"${safeTitle}",${t.type},${t.category || 'Lainnya'},${t.amount || 0},${t.date || ''}`;
        })
        .join('\n');

      const csvContent = header + rows;
      const fileName = `DailyOS_Keuangan_${new Date().toISOString().split('T')[0]}.csv`;
      const dir = FileSystem.cacheDirectory || FileSystem.documentDirectory;

      if (!dir) {
        Alert.alert('Error', 'Direktori penyimpanan tidak tersedia.');
        return;
      }

      const fileUri = `${dir}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Laporan Keuangan',
        });
      } else {
        Alert.alert('Tersimpan', `File berhasil dibuat di:\n${fileUri}`);
      }
    } catch (e: any) {
      console.log('ERROR EXPORT CSV:', e);
      Alert.alert('Error', e?.message || 'Gagal mengekspor laporan CSV.');
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setAmountInput('');
    setType('EXPENSE');
    setCategory(EXPENSE_CATEGORIES[0]);
    setModalVisible(true);
  };

  const openEditModal = (item: Transaction) => {
    setEditingId(item.id);
    const existingTitle = getTxTitle(item);
    setTitle(existingTitle === 'Tanpa Judul' ? '' : existingTitle);
    setAmountInput(Number(item.amount || 0).toLocaleString('id-ID'));
    setType(item.type);
    const list = item.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setCategory(item.category && list.includes(item.category) ? item.category : list[0]);
    setModalVisible(true);
  };

  const handleSave = async () => {
    const cleanAmount = Number(amountInput.replace(/\D/g, ''));
    if (!title.trim() || !cleanAmount) {
      Alert.alert('Validasi', 'Judul dan nominal wajib diisi dengan benar.');
      return;
    }

    try {
      const text = title.trim();
      const payload = {
        title: text,
        description: text,
        note: text,
        notes: text,
        judul: text,
        keterangan: text,
        amount: cleanAmount,
        type,
        category,
      };

      if (editingId) {
        await apiRequest(`/transactions/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/transactions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setModalVisible(false);
      await loadTransactions();
    } catch (e) {
      Alert.alert('Error', 'Gagal menyimpan transaksi ke server.');
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Hapus Transaksi', 'Yakin ingin menghapus transaksi ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
            await loadTransactions();
          } catch (e) {
            Alert.alert('Error', 'Gagal menghapus transaksi.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Keuangan</Text>
            <Text style={styles.subtitle}>
              Geser transaksi ke kanan untuk Edit atau Hapus
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity style={styles.exportBtn} onPress={handleExportCSV}>
              <Ionicons name="download-outline" size={20} color="#0F172A" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
              <Ionicons name="add" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Ringkasan Saldo & Bar Rasio */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>SALDO BERJALAN</Text>
          <Text style={styles.summaryBalance}>{formatRupiah(balance)}</Text>

          <View style={styles.ratioBar}>
            <View style={[styles.ratioIncome, { flex: incomeRatio }]} />
            <View style={[styles.ratioExpense, { flex: 100 - incomeRatio }]} />
          </View>

          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.inLabel}>Pemasukan ({incomeRatio}%)</Text>
              <Text style={styles.inValue}>{formatRupiah(totalIncome)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.outLabel}>
                Pengeluaran ({100 - incomeRatio}%)
              </Text>
              <Text style={styles.outValue}>{formatRupiah(totalExpense)}</Text>
            </View>
          </View>
        </View>

        {/* Analitik Pengeluaran per Kategori & Budget Limit */}
        {expenseBreakdown.length > 0 && (
          <View style={styles.analyticsCard}>
            <View style={styles.analyticsHeaderRow}>
              <Text style={styles.analyticsTitle}>
                Analitik & Budget Kategori
              </Text>
              <TouchableOpacity
                style={styles.budgetBtn}
                onPress={openBudgetModal}
              >
                <Ionicons name="options-outline" size={14} color="#2563EB" />
                <Text style={styles.budgetBtnText}>Atur Budget</Text>
              </TouchableOpacity>
            </View>
            <View style={{ gap: 12, marginTop: 10 }}>
              {expenseBreakdown.map((item) => (
                <View key={item.category} style={{ gap: 4 }}>
                  <View style={styles.breakdownHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={styles.breakdownLabel}>{item.category}</Text>
                      {item.isOver && (
                        <Text style={styles.badgeOver}>Melebihi Budget!</Text>
                      )}
                      {item.isNear && (
                        <Text style={styles.badgeNear}>Hampir Habis</Text>
                      )}
                    </View>
                    <Text style={styles.breakdownValue}>
                      {item.limit > 0
                        ? `${formatRupiah(item.amount)} / ${formatRupiah(item.limit)} (${item.budgetPercent}%)`
                        : `${formatRupiah(item.amount)} (${item.sharePercent}%)`}
                    </Text>
                  </View>
                  <View style={styles.progressBg}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${item.fillPercent}%`,
                          backgroundColor: item.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari transaksi atau kategori..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filter Kategori Horizontal */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {FILTER_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catChip,
                selectedFilter === cat && styles.catChipActive,
              ]}
              onPress={() => setSelectedFilter(cat)}
            >
              <Text
                style={[
                  styles.catChipText,
                  selectedFilter === cat && styles.catChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {filteredTransactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="wallet-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Tidak ada transaksi yang cocok.</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filteredTransactions.map((item) => {
              const isIncome = item.type === 'INCOME';
              return (
                <SwipeableRow
                  key={item.id}
                  swipeDirection="right"
                  onEdit={() => openEditModal(item)}
                  onDelete={() => handleDelete(item.id)}
                >
                  <View style={styles.card}>
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: isIncome ? '#D1FAE5' : '#FEE2E2' },
                      ]}
                    >
                      <Ionicons
                        name={isIncome ? 'arrow-down-outline' : 'arrow-up-outline'}
                        size={18}
                        color={isIncome ? '#059669' : '#DC2626'}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>{getTxTitle(item)}</Text>
                      <Text style={styles.cardMeta}>
                        {item.category || 'Lainnya'}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.amountText,
                        { color: isIncome ? '#059669' : '#DC2626' },
                      ]}
                    >
                      {isIncome ? '+' : '-'}
                      {formatRupiah(item.amount)}
                    </Text>
                  </View>
                </SwipeableRow>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Atur Budget Limit */}
      <Modal
        visible={budgetModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBudgetModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Atur Budget Bulanan</Text>
              <TouchableOpacity onPress={() => setBudgetModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.subtitle}>
              Kosongkan jika kategori tidak memakai batas anggaran.
            </Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <View key={cat} style={styles.budgetRow}>
                  <Text style={styles.budgetCatName}>{cat}</Text>
                  <TextInput
                    style={[styles.input, { flex: 1 }]}
                    placeholder="Contoh: 1.500.000"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={budgetDrafts[cat] || ''}
                    onChangeText={(txt) =>
                      setBudgetDrafts((prev) => ({
                        ...prev,
                        [cat]: formatInputRupiah(txt),
                      }))
                    }
                  />
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSaveBudgets}>
              <Text style={styles.saveBtnText}>Simpan Budget</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Tambah / Edit Transaksi */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Transaksi' : 'Catat Transaksi'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  type === 'EXPENSE' && styles.typeBtnExpense,
                ]}
                onPress={() => handleTypeChange('EXPENSE')}
              >
                <Text
                  style={[
                    styles.typeText,
                    type === 'EXPENSE' && { color: '#FFFFFF' },
                  ]}
                >
                  Pengeluaran
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  type === 'INCOME' && styles.typeBtnIncome,
                ]}
                onPress={() => handleTypeChange('INCOME')}
              >
                <Text
                  style={[
                    styles.typeText,
                    type === 'INCOME' && { color: '#FFFFFF' },
                  ]}
                >
                  Pemasukan
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Judul</Text>
            <TextInput
              style={styles.input}
              placeholder={
                type === 'INCOME' ? 'Contoh: Gaji Bulanan' : 'Contoh: Makan Siang'
              }
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Nominal (Rp)</Text>
            <TextInput
              style={styles.input}
              placeholder="100.000"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={amountInput}
              onChangeText={(txt) => setAmountInput(formatInputRupiah(txt))}
            />

            <Text style={styles.label}>
              Kategori {type === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {activeCategories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catChip,
                    category === cat &&
                      (type === 'INCOME'
                        ? styles.catChipIncomeActive
                        : styles.catChipActive),
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      category === cat && styles.catChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {editingId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  exportBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryCard: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 18,
    gap: 8,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  summaryBalance: { fontSize: 26, fontWeight: 'bold', color: '#FFFFFF' },
  ratioBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: '#334155',
    marginTop: 4,
  },
  ratioIncome: { backgroundColor: '#10B981' },
  ratioExpense: { backgroundColor: '#EF4444' },
  summaryRow: { flexDirection: 'row', gap: 16, marginTop: 4 },
  summaryItem: { flex: 1 },
  inLabel: { fontSize: 11, color: '#6EE7B7' },
  inValue: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
  outLabel: { fontSize: 11, color: '#FCA5A5' },
  outValue: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
  analyticsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
  },
  analyticsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  analyticsTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  budgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
  },
  budgetBtnText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabel: { fontSize: 12, fontWeight: '600', color: '#334155' },
  breakdownValue: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  badgeOver: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeNear: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  progressBg: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4 },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  budgetCatName: {
    width: 90,
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  amountText: { fontSize: 14, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#0F172A' },
  typeRow: { flexDirection: 'row', gap: 10, marginVertical: 4 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  typeBtnExpense: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  typeBtnIncome: { backgroundColor: '#059669', borderColor: '#059669' },
  typeText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  label: { fontSize: 12, fontWeight: '700', color: '#475569', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catChipIncomeActive: { backgroundColor: '#059669', borderColor: '#059669' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  catChipTextActive: { color: '#FFFFFF' },
  saveBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});