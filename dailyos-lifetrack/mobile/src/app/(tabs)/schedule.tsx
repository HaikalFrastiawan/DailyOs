// src/app/(tabs)/schedule.tsx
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../../services/api';

type Category = 'WORK' | 'STUDY' | 'WORKOUT' | 'PERSONAL';

interface TimeBlock {
  id: number;
  title: string;
  category: Category;
  startTime: string;
  endTime: string;
  isCompleted: boolean;
}

const STORAGE_KEY = '@dailyos_time_blocks';

const CATEGORY_COLORS: Record<Category, { bg: string; text: string; label: string }> = {
  WORK: { bg: '#DBEAFE', text: '#1D4ED8', label: 'Kerja' },
  STUDY: { bg: '#EDE9FE', text: '#6D28D9', label: 'Kuliah' },
  WORKOUT: { bg: '#D1FAE5', text: '#047857', label: 'Olahraga' },
  PERSONAL: { bg: '#FEF3C7', text: '#B45309', label: 'Pribadi' },
};

export default function ScheduleScreen() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('WORK');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:30');

  useEffect(() => {
    const loadBlocks = async () => {
      try {
        const data = await apiRequest<any[]>('/time-blocks');
        const mapped: TimeBlock[] = data.map((item) => ({
          id: item.id,
          title: item.title,
          category: item.category,
          startTime: item.start_time?.slice(0, 5) || '08:00',
          endTime: item.end_time?.slice(0, 5) || '09:00',
          isCompleted: Boolean(item.is_completed),
        }));
        setBlocks(mapped);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mapped));
      } catch (e) {
        console.log('Backend belum terjangkau, memakai data lokal:', e);
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setBlocks(JSON.parse(saved));
      }
    };
    loadBlocks();
  }, []);

  const saveBlocks = async (updated: TimeBlock[]) => {
    setBlocks(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log('Gagal menyimpan jadwal:', e);
    }
  };

  const handleAddBlock = async () => {
    if (!title.trim()) {
      Alert.alert('Judul kosong', 'Isi nama kegiatan terlebih dahulu.');
      return;
    }

    try {
      const today = new Date().toISOString().slice(0, 10);
      const created = await apiRequest<any>('/time-blocks', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          category,
          date: today,
          start_time: startTime.trim() || '08:00',
          end_time: endTime.trim() || '09:00',
        }),
      });

      const newBlock: TimeBlock = {
        id: created.id,
        title: created.title,
        category: created.category,
        startTime: created.start_time?.slice(0, 5) || startTime,
        endTime: created.end_time?.slice(0, 5) || endTime,
        isCompleted: false,
      };

      await saveBlocks([...blocks, newBlock]);
      setTitle('');
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan', 'Pastikan backend Express sedang berjalan.');
      console.log('Error POST time-block:', e);
    }
  };

  const toggleComplete = async (id: number) => {
    try {
      await apiRequest(`/time-blocks/${id}/toggle`, { method: 'PATCH' });
      const updated = blocks.map((b) =>
        b.id === id ? { ...b, isCompleted: !b.isCompleted } : b
      );
      await saveBlocks(updated);
    } catch (e) {
      Alert.alert('Gagal update', 'Tidak dapat terhubung ke server backend.');
      console.log('Error PATCH time-block:', e);
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Hapus Jadwal', 'Yakin ingin menghapus jadwal ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/time-blocks/${id}`, { method: 'DELETE' });
            await saveBlocks(blocks.filter((b) => b.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Tidak dapat terhubung ke server.');
            console.log('Error DELETE time-block:', e);
          }
        },
      },
    ]);
  };

  const completedCount = blocks.filter((b) => b.isCompleted).length;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryLabel}>PROGRES HARI INI</Text>
            <Text style={styles.summaryValue}>
              {completedCount} / {blocks.length} Selesai
            </Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addButtonText}>Tambah</Text>
          </TouchableOpacity>
        </View>

        {blocks.map((block) => {
          const catStyle = CATEGORY_COLORS[block.category];
          return (
            <TouchableOpacity
              key={block.id}
              style={[styles.card, block.isCompleted && styles.cardDone]}
              onPress={() => toggleComplete(block.id)}
              onLongPress={() => handleDelete(block.id)}
            >
              <Ionicons
                name={block.isCompleted ? 'checkbox' : 'square-outline'}
                size={24}
                color={block.isCompleted ? '#10B981' : '#94A3B8'}
              />
              <View style={styles.info}>
                <Text style={[styles.title, block.isCompleted && styles.titleDone]}>
                  {block.title}
                </Text>
                <Text style={styles.time}>
                  {block.startTime} - {block.endTime}
                </Text>
              </View>
              <View style={[styles.badge, { backgroundColor: catStyle.bg }]}>
                <Text style={[styles.badgeText, { color: catStyle.text }]}>
                  {catStyle.label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <Text style={styles.hintText}>
          Ketuk untuk centang selesai • Tekan & tahan untuk menghapus
        </Text>
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Tambah Time Block</Text>

            <Text style={styles.inputLabel}>Nama Kegiatan</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Ngoding Fitur API"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.inputLabel}>Kategori</Text>
            <View style={styles.categoryRow}>
              {(['WORK', 'STUDY', 'WORKOUT', 'PERSONAL'] as Category[]).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, category === cat && styles.catChipActive]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      category === cat && styles.catChipTextActive,
                    ]}
                  >
                    {CATEGORY_COLORS[cat].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.timeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Mulai</Text>
                <TextInput
                  style={styles.input}
                  placeholder="08:00"
                  value={startTime}
                  onChangeText={setStartTime}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Selesai</Text>
                <TextInput
                  style={styles.input}
                  placeholder="09:30"
                  value={endTime}
                  onChangeText={setEndTime}
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleAddBlock}
              >
                <Text style={styles.saveBtnText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 12 },
  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 },
  summaryValue: { fontSize: 20, fontWeight: 'bold', color: '#0F172A', marginTop: 2 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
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
  cardDone: { opacity: 0.65 },
  info: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  titleDone: { textDecorationLine: 'line-through', color: '#64748B' },
  time: { fontSize: 12, color: '#64748B', marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  hintText: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 6 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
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
  timeRow: { flexDirection: 'row', gap: 10 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '600' },
  saveBtn: { backgroundColor: '#2563EB' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '600' },
});