// src/app/(tabs)/finance.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Keyboard,
  TouchableWithoutFeedback,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../../services/api';

type TransactionType = 'INCOME' | 'EXPENSE';

interface Transaction {
  id: number;
  type: TransactionType;
  category: string;
  amount: number;
  notes: string;
  date: string;
}

const STORAGE_KEY = '@dailyos_transactions';

const EXPENSE_CATEGORIES = ['Makan & Minum', 'Transportasi', 'Kuliah', 'Belanja', 'Tagihan', 'Lainnya'];
const INCOME_CATEGORIES = ['Gaji / Uang Saku', 'Freelance', 'Bonus', 'Lainnya'];

function formatRupiah(num: number): string {
  return 'Rp' + num.toLocaleString('id-ID');
}

function formatInputNumber(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export default function FinanceScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [category, setCategory] = useState('Makan & Minum');
  const [amountDisplay, setAmountDisplay] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const data = await apiRequest<any[]>('/transactions');
        const mapped: Transaction[] = data.map((item) => ({
          id: item.id,
          type: item.type,
          category: item.category,
          amount: Number(item.amount),
          notes: item.notes || '-',
          date: item.transaction_date
            ? new Date(item.transaction_date).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
              })
            : 'Hari ini',
        }));
        setTransactions(mapped);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
      } catch (e) {
        console.log('Backend belum terjangkau, memakai data lokal:', e);
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setTransactions(JSON.parse(saved));
      }
    };
    loadTransactions();
  }, []);

  const saveTransactions = async (updated: Transaction[]) => {
    setTransactions(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log('Gagal menyimpan transaksi:', e);
    }
  };

  const handleOpenModal = () => {
    setType('EXPENSE');
    setCategory('Makan & Minum');
    setAmountDisplay('');
    setNotes('');
    setModalVisible(true);
  };

  const handleSwitchType = (selected: TransactionType) => {
    setType(selected);
    setCategory(selected === 'EXPENSE' ? 'Makan & Minum' : 'Gaji / Uang Saku');
  };

  const handleAmountChange = (text: string) => {
    setAmountDisplay(formatInputNumber(text));
  };

  const handleAddTransaction = async () => {
    Keyboard.dismiss();
    const numericAmount = parseInt(amountDisplay.replace(/[^0-9]/g, ''), 10);
    if (!numericAmount || numericAmount <= 0) {
      Alert.alert('Nominal tidak valid', 'Masukkan nominal lebih dari Rp0.');
      return;
    }

    try {
      const created = await apiRequest<any>('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          type,
          category,
          amount: numericAmount,
          notes: notes.trim() || '-',
        }),
      });

      const newTx: Transaction = {
        id: created.id,
        type: created.type,
        category: created.category,
        amount: Number(created.amount),
        notes: created.notes || '-',
        date: new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
        }),
      };

      await saveTransactions([newTx, ...transactions]);
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan', 'Periksa koneksi internet atau jaringan kamu.');
      console.log('Error POST transaction:', e);
    }
  };

  const handleDelete = (id: number, cat: string) => {
    Alert.alert('Hapus Transaksi', `Hapus transaksi "${cat}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
            await saveTransactions(transactions.filter((t) => t.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Coba lagi beberapa saat.');
            console.log('Error DELETE transaction:', e);
          }
        },
      },
    ]);
  };

  const totalIncome = transactions
    .filter((t) => t.type === 'INCOME')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;
  const activeCategories = type === 'EXPENSE' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>SALDO BERJALAN</Text>
          <Text style={styles.balanceAmount}>{formatRupiah(balance)}</Text>

          <View style={styles.summaryRow}>
            <View style={styles.summaryBox}>
              <View style={styles.summaryHeader}>
                <Ionicons name="arrow-down-circle" size={16} color="#10B981" />
                <Text style={styles.summaryLabel}>Pemasukan</Text>
              </View>
              <Text style={styles.incomeText}>{formatRupiah(totalIncome)}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.summaryBox}>
              <View style={styles.summaryHeader}>
                <Ionicons name="arrow-up-circle" size={16} color="#EF4444" />
                <Text style={styles.summaryLabel}>Pengeluaran</Text>
              </View>
              <Text style={styles.expenseText}>{formatRupiah(totalExpense)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Riwayat Transaksi</Text>
          <TouchableOpacity style={styles.addButton} onPress={handleOpenModal}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addButtonText}>Catat</Text>
          </TouchableOpacity>
        </View>

        {transactions.map((tx) => (
          <View key={tx.id} style={styles.txCard}>
            <View
              style={[
                styles.txIcon,
                { backgroundColor: tx.type === 'INCOME' ? '#D1FAE5' : '#FEE2E2' },
              ]}
            >
              <Ionicons
                name={tx.type === 'INCOME' ? 'arrow-down' : 'arrow-up'}
                size={20}
                color={tx.type === 'INCOME' ? '#059669' : '#DC2626'}
              />
            </View>

            <View style={styles.txInfo}>
              <Text style={styles.txCategory}>{tx.category}</Text>
              <Text style={styles.txNotes} numberOfLines={1}>
                {tx.notes} • {tx.date}
              </Text>
            </View>

            <Text
              style={[
                styles.txAmount,
                { color: tx.type === 'INCOME' ? '#059669' : '#DC2626' },
              ]}
            >
              {tx.type === 'INCOME' ? '+' : '-'}
              {formatRupiah(tx.amount)}
            </Text>

            <TouchableOpacity
              onPress={() => handleDelete(tx.id, tx.category)}
              style={styles.deleteBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={17} color="#94A3B8" />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Catat Transaksi</Text>
                <TouchableOpacity
                  onPress={() => {
                    Keyboard.dismiss();
                    setModalVisible(false);
                  }}
                >
                  <Ionicons name="close" size={24} color="#64748B" />
                </TouchableOpacity>
              </View>

              <View style={styles.typeToggle}>
                <TouchableOpacity
                  style={[styles.typeBtn, type === 'EXPENSE' && styles.typeBtnExpenseActive]}
                  onPress={() => handleSwitchType('EXPENSE')}
                >
                  <Text
                    style={[
                      styles.typeBtnText,
                      type === 'EXPENSE' && styles.typeBtnTextActive,
                    ]}
                  >
                    Pengeluaran
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeBtn, type === 'INCOME' && styles.typeBtnIncomeActive]}
                  onPress={() => handleSwitchType('INCOME')}
                >
                  <Text
                    style={[
                      styles.typeBtnText,
                      type === 'INCOME' && styles.typeBtnTextActive,
                    ]}
                  >
                    Pemasukan
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>Nominal</Text>
                <TouchableOpacity onPress={Keyboard.dismiss}>
                  <Text style={styles.hideKbText}>Tutup Keyboard</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.currencyInputWrapper}>
                <Text style={styles.currencyPrefix}>Rp</Text>
                <TextInput
                  style={styles.currencyInput}
                  placeholder="0"
                  keyboardType="number-pad"
                  returnKeyType="done"
                  onSubmitEditing={Keyboard.dismiss}
                  value={amountDisplay}
                  onChangeText={handleAmountChange}
                />
              </View>

              <Text style={styles.inputLabel}>Kategori</Text>
              <View style={styles.categoryRow}>
                {activeCategories.map((cat) => (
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
              </View>

              <Text style={styles.inputLabel}>Catatan (Opsional)</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Beli makan siang"
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                value={notes}
                onChangeText={setNotes}
              />

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={() => {
                    Keyboard.dismiss();
                    setModalVisible(false);
                  }}
                >
                  <Text style={styles.cancelBtnText}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.saveBtn]}
                  onPress={handleAddTransaction}
                >
                  <Text style={styles.saveBtnText}>Simpan</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  balanceCard: {
    backgroundColor: '#0F172A',
    padding: 20,
    borderRadius: 18,
  },
  balanceLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8', letterSpacing: 0.6 },
  balanceAmount: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginTop: 6 },
  summaryRow: {
    flexDirection: 'row',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  summaryBox: { flex: 1 },
  divider: { width: 1, backgroundColor: '#1E293B', marginHorizontal: 14 },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryLabel: { fontSize: 12, color: '#94A3B8' },
  incomeText: { fontSize: 15, fontWeight: '700', color: '#34D399', marginTop: 4 },
  expenseText: { fontSize: 15, fontWeight: '700', color: '#F87171', marginTop: 4 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 4,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  txIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txInfo: { flex: 1 },
  txCategory: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  txNotes: { fontSize: 12, color: '#64748B', marginTop: 2 },
  txAmount: { fontSize: 14, fontWeight: '700' },
  deleteBtn: { padding: 4 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  typeToggle: { flexDirection: 'row', gap: 8, marginTop: 4 },
  typeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  typeBtnExpenseActive: { backgroundColor: '#EF4444' },
  typeBtnIncomeActive: { backgroundColor: '#10B981' },
  typeBtnText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  typeBtnTextActive: { color: '#FFFFFF' },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  hideKbText: { fontSize: 12, fontWeight: '600', color: '#2563EB' },
  currencyInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
  },
  currencyPrefix: { fontSize: 18, fontWeight: 'bold', color: '#0F172A', marginRight: 6 },
  currencyInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    paddingVertical: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
  },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  catChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  catChipTextActive: { color: '#FFFFFF' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '600' },
  saveBtn: { backgroundColor: '#2563EB' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700' },
});