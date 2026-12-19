// src/app/(tabs)/schedule.tsx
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
  Platform,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';
import { apiRequest } from '../../services/api';
import SwipeableRow from '../../components/SwipeableRow';

interface TimeBlock {
  id: number;
  title: string;
  category: string;
  start_time: string;
  end_time: string;
  is_completed: number | boolean;
}

const CATEGORIES = ['Fokus', 'Kerja', 'Belajar', 'Olahraga', 'Pribadi'];

function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function parseTimeToDate(timeStr: string): Date {
  const [h, m] = (timeStr || '08:00').split(':').map(Number);
  const d = new Date();
  d.setHours(isNaN(h) ? 8 : h, isNaN(m) ? 0 : m, 0, 0);
  return d;
}

// Jadwalkan notifikasi 10 menit sebelum jadwal dimulai
async function scheduleBlockReminder(title: string, startTime: string) {
  try {
    const start = parseTimeToDate(startTime);
    const reminderTime = new Date(start.getTime() - 10 * 60 * 1000);
    if (reminderTime.getTime() <= Date.now()) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Pengingat Jadwal: ${title}`,
        body: `Akan dimulai dalam 10 menit (${startTime}).`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderTime,
      },
    });
  } catch (e) {
    console.log('Gagal menjadwalkan notifikasi time block:', e);
  }
}

export default function ScheduleScreen() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Modal Tambah / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Fokus');
  const [startDate, setStartDate] = useState(() => parseTimeToDate('08:00'));
  const [endDate, setEndDate] = useState(() => parseTimeToDate('09:00'));

  // Picker Jam
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const loadBlocks = useCallback(async () => {
    try {
      const data = await apiRequest<TimeBlock[]>('/time-blocks');
      setBlocks(data);
    } catch (e) {
      console.log('Gagal memuat jadwal:', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBlocks();
    }, [loadBlocks])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBlocks();
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Fokus');
    setStartDate(parseTimeToDate('08:00'));
    setEndDate(parseTimeToDate('09:00'));
    setShowStartPicker(false);
    setShowEndPicker(false);
    setModalVisible(true);
  };

  const openEditModal = (item: TimeBlock) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category || 'Fokus');
    setStartDate(parseTimeToDate(item.start_time));
    setEndDate(parseTimeToDate(item.end_time));
    setShowStartPicker(false);
    setShowEndPicker(false);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validasi', 'Judul jadwal tidak boleh kosong.');
      return;
    }

    const start_time = formatTime(startDate);
    const end_time = formatTime(endDate);
    const today = new Date().toISOString().split('T')[0]; // contoh: "2026-12-19"

    try {
      if (editingId) {
        await apiRequest(`/time-blocks/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: title.trim(),
            category,
            date: today,
            start_time,
            end_time,
          }),
        });
      } else {
        await apiRequest('/time-blocks', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            category,
            date: today,
            start_time,
            end_time,
            is_completed: false,
          }),
        });
        await scheduleBlockReminder(title.trim(), start_time);
      }

      setModalVisible(false);
      await loadBlocks();
   } catch (e: any) {
  console.log('ERROR SIMPAN JADWAL:', e);
  Alert.alert('Error', e?.message || 'Gagal menyimpan jadwal ke server.');
}
  };

  const handleToggleComplete = async (item: TimeBlock) => {
    try {
      await apiRequest(`/time-blocks/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...item,
          is_completed: !item.is_completed,
        }),
      });
      await loadBlocks();
    } catch (e) {
      console.log('Gagal mengubah status:', e);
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
            await loadBlocks();
          } catch (e) {
            Alert.alert('Error', 'Gagal menghapus jadwal.');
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
            <Text style={styles.title}>Jadwal & Time Block</Text>
            <Text style={styles.subtitle}>
              Geser kartu ke kanan untuk Edit atau Hapus
            </Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {blocks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Belum ada jadwal hari ini.</Text>
            <Text style={styles.emptySub}>
              Tekan tombol + di kanan atas untuk menambahkan.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {blocks.map((item) => {
              const done = Boolean(item.is_completed);
              return (
                <SwipeableRow
                  key={item.id}
                  swipeDirection="right"
                  onEdit={() => openEditModal(item)}
                  onDelete={() => handleDelete(item.id)}
                >
                  <View style={[styles.card, done && styles.cardDone]}>
                    <TouchableOpacity
                      style={styles.checkBtn}
                      onPress={() => handleToggleComplete(item)}
                    >
                      <Ionicons
                        name={done ? 'checkmark-circle' : 'ellipse-outline'}
                        size={26}
                        color={done ? '#10B981' : '#94A3B8'}
                      />
                    </TouchableOpacity>

                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, done && styles.textDone]}>
                        {item.title}
                      </Text>
                      <View style={styles.metaRow}>
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color="#64748B"
                        />
                        <Text style={styles.metaText}>
                          {item.start_time} – {item.end_time}
                        </Text>
                        <View style={styles.catBadge}>
                          <Text style={styles.catText}>{item.category}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </SwipeableRow>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Tambah / Edit Jadwal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Jadwal' : 'Tambah Jadwal Baru'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Judul Kegiatan</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Deep Work Coding"
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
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

            <View style={styles.timeRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Mulai</Text>
                <TouchableOpacity
                  style={styles.timeBtn}
                  onPress={() => {
                    setShowEndPicker(false);
                    setShowStartPicker(!showStartPicker);
                  }}
                >
                  <Ionicons name="time-outline" size={18} color="#2563EB" />
                  <Text style={styles.timeBtnText}>{formatTime(startDate)}</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Selesai</Text>
                <TouchableOpacity
                  style={styles.timeBtn}
                  onPress={() => {
                    setShowStartPicker(false);
                    setShowEndPicker(!showEndPicker);
                  }}
                >
                  <Ionicons name="time-outline" size={18} color="#2563EB" />
                  <Text style={styles.timeBtnText}>{formatTime(endDate)}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {showStartPicker && (
              <DateTimePicker
                value={startDate}
                mode="time"
                is24Hour
                themeVariant="light"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, selected) => {
                  if (Platform.OS !== 'ios') setShowStartPicker(false);
                  if (selected) setStartDate(selected);
                }}
              />
            )}

            {showEndPicker && (
              <DateTimePicker
                value={endDate}
                mode="time"
                is24Hour
                themeVariant="light"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, selected) => {
                  if (Platform.OS !== 'ios') setShowEndPicker(false);
                  if (selected) setEndDate(selected);
                }}
              />
            )}

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {editingId ? 'Simpan Perubahan' : 'Simpan & Aktifkan Pengingat'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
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
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { fontSize: 15, fontWeight: '600', color: '#334155' },
  emptySub: { fontSize: 12, color: '#94A3B8', textAlign: 'center' },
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
  cardDone: { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1' },
  checkBtn: { padding: 2 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  textDone: { textDecorationLine: 'line-through', color: '#64748B' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  metaText: { fontSize: 12, color: '#64748B' },
  catBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginLeft: 4,
  },
  catText: { fontSize: 11, fontWeight: '600', color: '#2563EB' },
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
    marginBottom: 4,
  },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#0F172A' },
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
  timeRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  timeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
  },
  timeBtnText: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  saveBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});