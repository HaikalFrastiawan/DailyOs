// src/app/(tabs)/review.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ReviewEntry {
  id: number;
  weekLabel: string;
  wins: string;
  blocker: string;
  nextFocus: string;
}

const STORAGE_KEY = '@dailyos_weekly_reviews';

export default function ReviewScreen() {
  const [wins, setWins] = useState('');
  const [blocker, setBlocker] = useState('');
  const [nextFocus, setNextFocus] = useState('');
  const [history, setHistory] = useState<ReviewEntry[]>([]);

  // Ringkasan cepat (sementara statis sebelum ditarik dari backend)
  const [stats, setStats] = useState({
    workoutDone: 3,
    timeBlockPercent: 75,
    totalExpense: 325000,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setHistory(JSON.parse(saved));

        // Hitung ringkasan sederhana dari data AsyncStorage lokal
        const rawBlocks = await AsyncStorage.getItem('@dailyos_time_blocks');
        const rawTx = await AsyncStorage.getItem('@dailyos_transactions');

        let workoutDone = 0;
        let timeBlockPercent = 0;
        if (rawBlocks) {
          const blocks = JSON.parse(rawBlocks);
          const completed = blocks.filter((b: any) => b.isCompleted).length;
          workoutDone = blocks.filter(
            (b: any) => b.category === 'WORKOUT' && b.isCompleted
          ).length;
          timeBlockPercent =
            blocks.length > 0 ? Math.round((completed / blocks.length) * 100) : 0;
        }

        let totalExpense = 0;
        if (rawTx) {
          const txs = JSON.parse(rawTx);
          totalExpense = txs
            .filter((t: any) => t.type === 'EXPENSE')
            .reduce((sum: number, t: any) => sum + Number(t.amount || 0), 0);
        }

        setStats({ workoutDone, timeBlockPercent, totalExpense });
      } catch (e) {
        console.log('Gagal memuat data review:', e);
      }
    };
    loadData();
  }, []);

  const handleSaveReview = async () => {
    if (!wins.trim() && !blocker.trim() && !nextFocus.trim()) {
      Alert.alert('Form kosong', 'Isi minimal satu pertanyaan refleksi terlebih dahulu.');
      return;
    }

    const weekLabel = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const newEntry: ReviewEntry = {
      id: Date.now(),
      weekLabel: `Minggu - ${weekLabel}`,
      wins: wins.trim() || '-',
      blocker: blocker.trim() || '-',
      nextFocus: nextFocus.trim() || '-',
    };

    const updated = [newEntry, ...history];
    setHistory(updated);
    setWins('');
    setBlocker('');
    setNextFocus('');

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      Alert.alert('Tersimpan', 'Refleksi mingguan berhasil disimpan!');
    } catch (e) {
      console.log('Gagal menyimpan refleksi:', e);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Statistik Mingguan */}
      <Text style={styles.sectionTitle}>Statistik Minggu Ini</Text>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="barbell-outline" size={20} color="#10B981" />
          <Text style={styles.statValue}>{stats.workoutDone}x</Text>
          <Text style={styles.statLabel}>Olahraga</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="checkbox-outline" size={20} color="#8B5CF6" />
          <Text style={styles.statValue}>{stats.timeBlockPercent}%</Text>
          <Text style={styles.statLabel}>Time Block</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="wallet-outline" size={20} color="#EF4444" />
          <Text style={styles.statValue}>
            Rp{(stats.totalExpense / 1000).toFixed(0)}k
          </Text>
          <Text style={styles.statLabel}>Pengeluaran</Text>
        </View>
      </View>

      {/* Radar Minggu Depan (H-14) */}
      <View style={styles.radarCard}>
        <View style={styles.radarHeader}>
          <Ionicons name="radio-outline" size={18} color="#2563EB" />
          <Text style={styles.radarTitle}>Radar Minggu Depan (H-14)</Text>
        </View>
        <Text style={styles.radarItem}>• STNK Motor Vario jatuh tempo 5 hari lagi</Text>
        <Text style={styles.radarItem}>• Ganti Oli Motor (450 km lagi)</Text>
      </View>

      {/* Form Refleksi 3 Pertanyaan */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Refleksi Mingguan</Text>

        <Text style={styles.inputLabel}>1. Wins (Pencapaian minggu ini)</Text>
        <TextInput
          style={styles.textarea}
          placeholder="Apa yang berjalan lancar minggu ini?"
          multiline
          value={wins}
          onChangeText={setWins}
        />

        <Text style={styles.inputLabel}>2. Blocker (Hambatan)</Text>
        <TextInput
          style={styles.textarea}
          placeholder="Apa yang menghambat atau membuat molor?"
          multiline
          value={blocker}
          onChangeText={setBlocker}
        />

        <Text style={styles.inputLabel}>3. Next Focus (Fokus minggu depan)</Text>
        <TextInput
          style={styles.textarea}
          placeholder="1-3 prioritas utama minggu depan..."
          multiline
          value={nextFocus}
          onChangeText={setNextFocus}
        />

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveReview}>
          <Text style={styles.saveBtnText}>Simpan Refleksi</Text>
        </TouchableOpacity>
      </View>

      {/* Riwayat Refleksi */}
      {history.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Riwayat Refleksi ({history.length})</Text>
          {history.map((item) => (
            <View key={item.id} style={styles.historyCard}>
              <Text style={styles.historyDate}>{item.weekLabel}</Text>
              <Text style={styles.historyText}>
                <Text style={styles.bold}>Wins:</Text> {item.wins}
              </Text>
              <Text style={styles.historyText}>
                <Text style={styles.bold}>Blocker:</Text> {item.blocker}
              </Text>
              <Text style={styles.historyText}>
                <Text style={styles.bold}>Next Focus:</Text> {item.nextFocus}
              </Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 4,
  },
  statValue: { fontSize: 18, fontWeight: 'bold', color: '#0F172A' },
  statLabel: { fontSize: 11, color: '#64748B' },
  radarCard: {
    backgroundColor: '#EFF6FF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 4,
  },
  radarHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  radarTitle: { fontSize: 13, fontWeight: '700', color: '#1E40AF' },
  radarItem: { fontSize: 12, color: '#1D4ED8' },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 4 },
  textarea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    minHeight: 56,
    textAlignVertical: 'top',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  historyCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  historyDate: { fontSize: 12, fontWeight: '700', color: '#2563EB', marginBottom: 2 },
  historyText: { fontSize: 13, color: '#334155' },
  bold: { fontWeight: '700', color: '#0F172A' },
});