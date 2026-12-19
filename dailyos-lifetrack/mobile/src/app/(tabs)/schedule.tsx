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
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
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

function formatTime(date: Date): string {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

export default function ScheduleScreen() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('WORK');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setHours(8, 0, 0, 0);
    return d;
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setHours(9, 30, 0, 0);
    return d;
  });

  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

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

  const handleStartChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowStartPicker(false);
    if (selected) setStartDate(selected);
  };

  const handleEndChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setShowEndPicker(false);
    if (selected) setEndDate(selected);
  };

  const handleAddBlock = async () => {
    if (!title.trim()) {
      Alert.alert('Judul belum diisi', 'Masukkan nama kegiatan terlebih dahulu.');
      return;
    }

    const startTimeStr = formatTime(startDate);
    const endTimeStr = formatTime(endDate);

    try {
      const today = new Date().toISOString().slice(0, 10);
      const created = await apiRequest<any>('/time-blocks', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          category,
          date: today,
          start_time: startTimeStr,
          end_time: endTimeStr,
        }),
      });

      const newBlock: TimeBlock = {
        id: created.id,
        title: created.title,
        category: created.category,
        startTime: created.start_time?.slice(0, 5) || startTimeStr,
        endTime: created.end_time?.slice(0, 5) || endTimeStr,
        isCompleted: false,
      };

      await saveBlocks([...blocks, newBlock]);
      setTitle('');
      setShowStartPicker(false);
      setShowEndPicker(false);
      setModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan', 'Periksa koneksi internet atau jaringan kamu.');
      console.log('Error POST time-block:', e);
    }
  };

  const toggleComplete = async (id: number) => {
    // Optimistic update agar terasa instan
    const previous = blocks;
    const optimistic = blocks.map((b) =>
      b.id === id ? { ...b, isCompleted: !b.isCompleted } : b
    );
    setBlocks(optimistic);

    try {
      await apiRequest(`/time-blocks/${id}/toggle`, { method: 'PATCH' });
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(optimistic));
    } catch (e) {
      setBlocks(previous);
      Alert.alert('Gagal memperbarui', 'Perubahan tidak tersimpan.');
      console.log('Error PATCH time-block:', e);
    }
  };

  const handleDelete = (id: number, itemTitle: string) => {
    Alert.alert('Hapus Jadwal', `Hapus "${itemTitle}" dari daftar?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/time-blocks/${id}`, { method: 'DELETE' });
            await saveBlocks(blocks.filter((b) => b.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Coba lagi beberapa saat.');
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

        {blocks.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="calendar-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Belum ada jadwal hari ini</Text>
          </View>
        ) : (
          blocks.map((block) => {
            const catStyle = CATEGORY_COLORS[block.category];
            return (
              <View key={block.id} style={[styles.card, block.isCompleted && styles.cardDone]}>
                <TouchableOpacity
                  style={styles.cardMain}
                  onPress={() => toggleComplete(block.id)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={block.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                    size={26}
                    color={block.isCompleted ? '#10B981' : '#94A3B8'}
                  />
                  <View style={styles.info}>
                    <Text style={[styles.title, block.isCompleted && styles.titleDone]}>
                      {block.title}
                    </Text>
                    <View style={styles.metaRow}>
                      <Ionicons name="time-outline" size={13} color="#64748B" />
                      <Text style={styles.time}>
                        {block.startTime} - {block.endTime}
                      </Text>
                      <View style={[styles.badge, { backgroundColor: catStyle.bg }]}>
                        <Text style={[styles.badgeText, { color: catStyle.text }]}>
                          {catStyle.label}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteIconBtn}
                  onPress={() => handleDelete(block.id, block.title)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="trash-outline" size={19} color="#EF4444" />
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tambah Time Block</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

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
                <Text style={styles.inputLabel}>Jam Mulai</Text>
                <TouchableOpacity
                  style={styles.timePickerBtn}
                  onPress={() => {
                    setShowEndPicker(false);
                    setShowStartPicker(!showStartPicker);
                  }}
                >
                  <Ionicons name="time-outline" size={18} color="#2563EB" />
                  <Text style={styles.timePickerText}>{formatTime(startDate)}</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Jam Selesai</Text>
                <TouchableOpacity
                  style={styles.timePickerBtn}
                  onPress={() => {
                    setShowStartPicker(false);
                    setShowEndPicker(!showEndPicker);
                  }}
                >
                  <Ionicons name="time-outline" size={18} color="#2563EB" />
                  <Text style={styles.timePickerText}>{formatTime(endDate)}</Text>
                </TouchableOpacity>
              </View>
            </View>

{showStartPicker && (
              <View style={styles.pickerContainer}>
                <DateTimePicker
                  value={startDate}
                  mode="time"
                  is24Hour
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  themeVariant="light"
                  textColor="#0F172A"
                  onChange={handleStartChange}
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity
                    style={styles.pickerDoneBtn}
                    onPress={() => setShowStartPicker(false)}
                  >
                    <Text style={styles.pickerDoneText}>Selesai Pilih Jam</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {showEndPicker && (
              <View style={styles.pickerContainer}>
                <DateTimePicker
                  value={endDate}
                  mode="time"
                  is24Hour
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  themeVariant="light"
                  textColor="#0F172A"
                  onChange={handleEndChange}
                />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity
                    style={styles.pickerDoneBtn}
                    onPress={() => setShowEndPicker(false)}
                  >
                    <Text style={styles.pickerDoneText}>Selesai Pilih Jam</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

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
                <Text style={styles.saveBtnText}>Simpan Jadwal</Text>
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
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 },
  summaryValue: { fontSize: 20, fontWeight: 'bold', color: '#0F172A', marginTop: 2 },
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
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: { fontSize: 14, color: '#94A3B8' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  cardDone: { backgroundColor: '#F8FAFC', opacity: 0.72 },
  cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  info: { flex: 1, gap: 4 },
  title: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  titleDone: { textDecorationLine: 'line-through', color: '#64748B' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  time: { fontSize: 12, color: '#64748B', marginRight: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  deleteIconBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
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
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
  },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  catChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  catChipTextActive: { color: '#FFFFFF' },
  timeRow: { flexDirection: 'row', gap: 10 },
  timePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  timePickerText: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  pickerContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pickerDoneBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pickerDoneText: { color: '#2563EB', fontWeight: '700', fontSize: 13 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '600' },
  saveBtn: { backgroundColor: '#2563EB' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700' },
});