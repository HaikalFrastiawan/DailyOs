// src/app/(tabs)/finance.tsx
import { useCallback, useState } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { apiRequest } from '../../services/api';
import SwipeableRow from '../../components/SwipeableRow';

interface Transaction {
  id: number;
  title: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  date?: string;
}

const CATEGORIES = ['Makan', 'Transport', 'Tagihan', 'Belanja', 'Gaji', 'Lainnya'];

function formatRupiah(num: number): string {
  return 'Rp' + Number(num || 0).toLocaleString('id-ID');
}

function formatInputRupiah(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export default function FinanceScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Modal Tambah / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [category, setCategory] = useState('Makan');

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
    }, [loadTransactions])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  };

  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const balance = totalIncome - totalExpense;

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setAmountInput('');
    setType('EXPENSE');
    setCategory('Makan');
    setModalVisible(true);
  };

  const openEditModal = (item: Transaction) => {
    setEditingId(item.id);
    setTitle(item.title);
    setAmountInput(Number(item.amount || 0).toLocaleString('id-ID'));
    setType(item.type);
    setCategory(item.category || 'Lainnya');
    setModalVisible(true);
  };

  const handleSave = async () => {
    const cleanAmount = Number(amountInput.replace(/\D/g, ''));
    if (!title.trim() || !cleanAmount) {
      Alert.alert('Validasi', 'Judul dan nominal wajib diisi dengan benar.');
      return;
    }

    try {
      const payload = {
        title: title.trim(),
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
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Ringkasan Saldo */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>SALDO BERJALAN</Text>
          <Text style={styles.summaryBalance}>{formatRupiah(balance)}</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.inLabel}>Pemasukan</Text>
              <Text style={styles.inValue}>{formatRupiah(totalIncome)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.outLabel}>Pengeluaran</Text>
              <Text style={styles.outValue}>{formatRupiah(totalExpense)}</Text>
            </View>
          </View>
        </View>

        {transactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="wallet-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Belum ada catatan transaksi.</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {transactions.map((item) => {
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
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardMeta}>{item.category}</Text>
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

      {/* Modal Tambah / Edit Transaksi */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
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
                  onPress={() => setType('EXPENSE')}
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
                  onPress={() => setType('INCOME')}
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
                placeholder="Contoh: Makan Siang"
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

              <Text style={styles.label}>Kategori</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
              >
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.catChip,
                      category === cat && styles.catChipActive,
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
          </View>
        </TouchableWithoutFeedback>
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
    gap: 6,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  summaryBalance: { fontSize: 26, fontWeight: 'bold', color: '#FFFFFF' },
  summaryRow: { flexDirection: 'row', gap: 16, marginTop: 8 },
  summaryItem: { flex: 1 },
  inLabel: { fontSize: 11, color: '#6EE7B7' },
  inValue: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
  outLabel: { fontSize: 11, color: '#FCA5A5' },
  outValue: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 2 },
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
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