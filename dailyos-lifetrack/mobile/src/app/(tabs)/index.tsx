// src/app/(tabs)/index.tsx
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Sapaan */}
      <View style={styles.header}>
        <Text style={styles.greeting}>Halo, Selamat Beraktivitas 👋</Text>
        <Text style={styles.dateText}>Ringkasan hari ini di DailyOS</Text>
      </View>

      {/* Peringatan Jatuh Tempo (H-7) */}
      <View style={styles.alertCard}>
        <Ionicons name="warning-outline" size={22} color="#B45309" />
        <View style={styles.alertTextWrap}>
          <Text style={styles.alertTitle}>Peringatan Servis / Dokumen (H-7)</Text>
          <Text style={styles.alertDesc}>Ganti Oli Motor (450 km lagi) • STNK jatuh tempo 5 hari lagi</Text>
        </View>
      </View>

      {/* Agenda Berikutnya */}
      <View style={styles.card}>
        <Text style={styles.cardLabel}>AGENDA BERIKUTNYA</Text>
        <View style={styles.agendaRow}>
          <View style={[styles.colorBar, { backgroundColor: '#8B5CF6' }]} />
          <View>
            <Text style={styles.agendaTitle}>Kuliah Pemrograman</Text>
            <Text style={styles.agendaTime}>19:00 - 21:00 • Ruang B204</Text>
          </View>
        </View>
      </View>

      {/* Ringkasan Pengeluaran Hari Ini */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardLabel}>PENGELUARAN HARI INI</Text>
          <Text style={styles.budgetLimit}>Batas: Rp100.000</Text>
        </View>
        <Text style={styles.expenseAmount}>Rp45.000</Text>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: '45%' }]} />
        </View>
        <Text style={styles.progressNote}>45% dari batas harian terpakai</Text>
      </View>

      {/* Quick Action Buttons */}
      <Text style={styles.sectionTitle}>Aksi Cepat</Text>
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(tabs)/finance')}
        >
          <Ionicons name="add-circle-outline" size={24} color="#2563EB" />
          <Text style={styles.actionText}>Catat Uang</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(tabs)/schedule')}
        >
          <Ionicons name="time-outline" size={24} color="#8B5CF6" />
          <Text style={styles.actionText}>Blok Waktu</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push('/(tabs)/assets')}
        >
          <Ionicons name="document-text-outline" size={24} color="#10B981" />
          <Text style={styles.actionText}>Cek Aset</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  header: { marginBottom: 4 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#0F172A' },
  dateText: { fontSize: 14, color: '#64748B', marginTop: 2 },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 10,
  },
  alertTextWrap: { flex: 1 },
  alertTitle: { fontWeight: '700', color: '#92400E', fontSize: 13 },
  alertDesc: { color: '#B45309', fontSize: 12, marginTop: 2 },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 },
  agendaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 12 },
  colorBar: { width: 4, height: 38, borderRadius: 4 },
  agendaTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  agendaTime: { fontSize: 13, color: '#64748B', marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  budgetLimit: { fontSize: 12, color: '#64748B' },
  expenseAmount: { fontSize: 26, fontWeight: 'bold', color: '#0F172A', marginTop: 6 },
  progressBg: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 8, marginTop: 10, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#2563EB', borderRadius: 8 },
  progressNote: { fontSize: 12, color: '#64748B', marginTop: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  quickActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  actionBtn: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  actionText: { fontSize: 12, fontWeight: '600', color: '#1E293B' },
});