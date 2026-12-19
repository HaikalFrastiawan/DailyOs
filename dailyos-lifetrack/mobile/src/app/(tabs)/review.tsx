// src/app/(tabs)/review.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { apiRequest } from '../../services/api';
import SwipeableRow from '../../components/SwipeableRow';

interface ReviewItem {
  id: number;
  wins: string;
  blockers: string;
  next_focus: string;
  created_at?: string;
}

export default function ReviewScreen() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [wins, setWins] = useState('');
  const [blockers, setBlockers] = useState('');
  const [nextFocus, setNextFocus] = useState('');

  const loadReviews = useCallback(async () => {
    try {
      const data = await apiRequest<ReviewItem[]>('/weekly-reviews');
      setReviews(data);
    } catch (e) {
      console.log('Gagal memuat review:', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReviews();
    }, [loadReviews])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReviews();
    setRefreshing(false);
  };

  const handleSave = async () => {
    if (!wins.trim() && !blockers.trim() && !nextFocus.trim()) {
      Alert.alert('Validasi', 'Isi minimal satu kolom evaluasi.');
      return;
    }

    const payload = {
      wins: wins.trim(),
      blockers: blockers.trim(),
      next_focus: nextFocus.trim(),
    };

    try {
      if (editingId) {
        await apiRequest(`/weekly-reviews/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/weekly-reviews', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setEditingId(null);
      setWins('');
      setBlockers('');
      setNextFocus('');
      await loadReviews();
      Alert.alert('Tersimpan', 'Evaluasi mingguan berhasil disimpan.');
    } catch (e) {
      Alert.alert('Error', 'Gagal menyimpan evaluasi ke server.');
    }
  };

  const handleEdit = (item: ReviewItem) => {
    setEditingId(item.id);
    setWins(item.wins || '');
    setBlockers(item.blockers || '');
    setNextFocus(item.next_focus || '');
  };

  const handleDelete = (id: number) => {
    Alert.alert('Hapus Evaluasi', 'Yakin ingin menghapus catatan evaluasi ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/weekly-reviews/${id}`, { method: 'DELETE' });
            await loadReviews();
          } catch (e) {
            Alert.alert('Error', 'Gagal menghapus evaluasi.');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.title}>Evaluasi Mingguan</Text>
      <Text style={styles.subtitle}>
        Refleksi singkat untuk menjaga fokus minggu depan
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.label}>Wins (Pencapaian Minggu Ini)</Text>
        <TextInput
          style={styles.input}
          multiline
          placeholder="Apa yang berjalan dengan baik?"
          placeholderTextColor="#94A3B8"
          value={wins}
          onChangeText={setWins}
        />

        <Text style={styles.label}>Blockers (Hambatan)</Text>
        <TextInput
          style={styles.input}
          multiline
          placeholder="Apa yang membuat terhambat?"
          placeholderTextColor="#94A3B8"
          value={blockers}
          onChangeText={setBlockers}
        />

        <Text style={styles.label}>Fokus Minggu Depan</Text>
        <TextInput
          style={styles.input}
          multiline
          placeholder="Prioritas utama minggu depan..."
          placeholderTextColor="#94A3B8"
          value={nextFocus}
          onChangeText={setNextFocus}
        />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          {editingId && (
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => {
                setEditingId(null);
                setWins('');
                setBlockers('');
                setNextFocus('');
              }}
            >
              <Text style={styles.cancelText}>Batal</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>
              {editingId ? 'Simpan Perubahan' : 'Simpan Evaluasi'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionHeader}>
        Riwayat Evaluasi (Geser kanan untuk Edit/Hapus)
      </Text>

      {reviews.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="sparkles-outline" size={32} color="#94A3B8" />
          <Text style={styles.emptyText}>Belum ada riwayat evaluasi.</Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {reviews.map((item) => (
            <SwipeableRow
              key={item.id}
              swipeDirection="right"
              onEdit={() => handleEdit(item)}
              onDelete={() => handleDelete(item.id)}
            >
              <View style={styles.card}>
                <Text style={styles.cardLabel}>Wins</Text>
                <Text style={styles.cardText}>{item.wins || '-'}</Text>
                <Text style={[styles.cardLabel, { marginTop: 6 }]}>Blockers</Text>
                <Text style={styles.cardText}>{item.blockers || '-'}</Text>
                <Text style={[styles.cardLabel, { marginTop: 6 }]}>
                  Fokus Minggu Depan
                </Text>
                <Text style={styles.cardText}>{item.next_focus || '-'}</Text>
              </View>
            </SwipeableRow>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: -6 },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    minHeight: 56,
    textAlignVertical: 'top',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: { color: '#475569', fontSize: 14, fontWeight: '600' },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginTop: 6,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { fontSize: 14, color: '#64748B', fontWeight: '600' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  cardLabel: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  cardText: { fontSize: 13, color: '#1E293B', marginTop: 2 },
});