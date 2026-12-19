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

type TimeBlockCategory = 'WORK' | 'STUDY' | 'WORKOUT' | 'PERSONAL';

const CategoryColors: Record<TimeBlockCategory, string> = {
  WORK: '#3B82F6',     // Biru = Kerja
  STUDY: '#8B5CF6',    // Ungu = Kuliah
  WORKOUT: '#10B981',  // Hijau = Olahraga
  PERSONAL: '#F59E0B', // Kuning = Pribadi
};

const CategoryLabels: Record<TimeBlockCategory, string> = {
  WORK: 'Kerja',
  STUDY: 'Kuliah',
  WORKOUT: 'Olahraga',
  PERSONAL: 'Pribadi',
};

interface TimeBlock {
  id: number;
  title: string;
  category: TimeBlockCategory;
  time: string;
  isCompleted: boolean;
}

const STORAGE_KEY = '@dailyos_time_blocks';

const INITIAL_BLOCKS: TimeBlock[] = [
  { id: 1, title: 'Olahraga Pagi', category: 'WORKOUT', time: '06:00 - 07:00', isCompleted: true },
  { id: 2, title: 'Kerja / Ngoding Proyek', category: 'WORK', time: '09:00 - 17:00', isCompleted: false },
  { id: 3, title: 'Kuliah Malam', category: 'STUDY', time: '19:00 - 21:00', isCompleted: false },
  { id: 4, title: 'Istirahat & Baca Buku', category: 'PERSONAL', time: '21:30 - 22:30', isCompleted: false },
];

export default function ScheduleScreen() {
  const [blocks, setBlocks] = useState<TimeBlock[]>(INITIAL_BLOCKS);
  const [modalVisible, setModalVisible] = useState(false);

  // State form tambah blok baru
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newCategory, setNewCategory] = useState<TimeBlockCategory>('WORK');

  // Load data dari AsyncStorage saat halaman pertama kali dibuka
  useEffect(() => {
    const loadBlocks = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setBlocks(JSON.parse(saved));
        }
      } catch (e) {
        console.log('Gagal memuat data:', e);
      }
    };
    loadBlocks();
  }, []);

  // Simpan setiap ada perubahan data
  const saveBlocks = async (updated: TimeBlock[]) => {
    setBlocks(updated);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log('Gagal menyimpan data:', e);
    }
  };

  const toggleComplete = (id: number) => {
    const updated = blocks.map((item) =>
      item.id === id ? { ...item, isCompleted: !item.isCompleted } : item
    );
    saveBlocks(updated);
  };

  const handleAddBlock = () => {
    if (!newTitle.trim() || !newTime.trim()) {
      Alert.alert('Input kurang', 'Isi judul dan waktu terlebih dahulu.');
      return;
    }

    const newBlock: TimeBlock = {
      id: Date.now(),
      title: newTitle.trim(),
      time: newTime.trim(),
      category: newCategory,
      isCompleted: false,
    };

    saveBlocks([...blocks, newBlock]);
    setNewTitle('');
    setNewTime('');
    setNewCategory('WORK');
    setModalVisible(false);
  };

  const completedCount = blocks.filter((b) => b.isCompleted).length;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.subtitle}>Timeline Hari Ini</Text>
            <Text style={styles.progressText}>
              {completedCount}/{blocks.length} selesai
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addButtonText}>Tambah</Text>
          </TouchableOpacity>
        </View>

        {blocks.map((block) => (
          <TouchableOpacity
            key={block.id}
            style={[styles.blockCard, block.isCompleted && styles.completedCard]}
            onPress={() => toggleComplete(block.id)}
          >
            <View style={[styles.indicator, { backgroundColor: CategoryColors[block.category] }]} />
            <View style={styles.info}>
              <Text style={styles.time}>{block.time}</Text>
              <Text style={[styles.title, block.isCompleted && styles.strikeText]}>
                {block.title}
              </Text>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: CategoryColors[block.category] + '20' },
                ]}
              >
                <Text style={[styles.badgeText, { color: CategoryColors[block.category] }]}>
                  {CategoryLabels[block.category]}
                </Text>
              </View>
            </View>
            <Ionicons
              name={block.isCompleted ? 'checkbox' : 'square-outline'}
              size={26}
              color={block.isCompleted ? '#10B981' : '#94A3B8'}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Modal Tambah Blok Waktu */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Tambah Blok Waktu</Text>

            <Text style={styles.inputLabel}>Judul Kegiatan</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Belajar TypeScript"
              value={newTitle}
              onChangeText={setNewTitle}
            />

            <Text style={styles.inputLabel}>Waktu</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: 20:00 - 21:30"
              value={newTime}
              onChangeText={setNewTime}
            />

            <Text style={styles.inputLabel}>Kategori</Text>
            <View style={styles.categoryRow}>
              {(['WORK', 'STUDY', 'WORKOUT', 'PERSONAL'] as TimeBlockCategory[]).map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catChip,
                    newCategory === cat && {
                      backgroundColor: CategoryColors[cat],
                      borderColor: CategoryColors[cat],
                    },
                  ]}
                  onPress={() => setNewCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      newCategory === cat && { color: '#FFFFFF' },
                    ]}
                  >
                    {CategoryLabels[cat]}
                  </Text>
                </TouchableOpacity>
              ))}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  subtitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  progressText: { fontSize: 12, color: '#64748B', marginTop: 2 },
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
  blockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  completedCard: { opacity: 0.7 },
  indicator: { width: 5, height: 52, borderRadius: 4 },
  info: { flex: 1, gap: 3 },
  time: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  strikeText: { textDecorationLine: 'line-through', color: '#64748B' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 2 },
  badgeText: { fontSize: 11, fontWeight: '700' },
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
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '600' },
  saveBtn: { backgroundColor: '#2563EB' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '600' },
});