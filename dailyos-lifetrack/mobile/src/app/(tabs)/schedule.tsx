// src/app/(tabs)/schedule.tsx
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
import DateTimePicker from '@react-native-community/datetimepicker';
import { apiRequest } from '../../services/api';
import SwipeableRow from '../../components/SwipeableRow';

interface TimeBlock {
  id: number;
  title: string;
  category?: string;
  date?: string;
  start_time: string;
  end_time: string;
  is_completed?: boolean | number;
}

const CATEGORIES = ['Kerja', 'Kuliah', 'Olahraga', 'Pribadi', 'Istirahat', 'Lainnya'];
const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function toDateStr(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function generateDateStrip(): { dateStr: string; dayName: string; dayNum: number; isToday: boolean }[] {
  const today = new Date();
  const todayStr = toDateStr(today);
  const items = [];
  for (let i = -2; i <= 5; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);
    const dateStr = toDateStr(d);
    items.push({
      dateStr,
      dayName: DAY_NAMES[d.getDay()],
      dayNum: d.getDate(),
      isToday: dateStr === todayStr,
    });
  }
  return items;
}

export default function ScheduleScreen() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const dateStrip = useMemo(() => generateDateStrip(), []);
  const [selectedDate, setSelectedDate] = useState<string>(toDateStr(new Date()));

  // Modal Tambah / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Kerja');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1);
    return d;
  });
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

  // Filter jadwal berdasarkan tanggal yang dipilih
  const filteredBlocks = useMemo(() => {
    return blocks
      .filter((b) => {
        if (!b.date) return selectedDate === toDateStr(new Date());
        return b.date.slice(0, 10) === selectedDate;
      })
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
  }, [blocks, selectedDate]);

  const completedCount = filteredBlocks.filter((b) => Boolean(b.is_completed)).length;

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Kerja');
    const now = new Date();
    const later = new Date();
    later.setHours(now.getHours() + 1);
    setStartDate(now);
    setEndDate(later);
    setModalVisible(true);
  };

  const openEditModal = (item: TimeBlock) => {
    setEditingId(item.id);
    setTitle(item.title || '');
    setCategory(item.category || 'Lainnya');
    if (item.start_time) {
      const [h, m] = item.start_time.split(':').map(Number);
      const sd = new Date();
      sd.setHours(h || 0, m || 0, 0, 0);
      setStartDate(sd);
    }
    if (item.end_time) {
      const [h, m] = item.end_time.split(':').map(Number);
      const ed = new Date();
      ed.setHours(h || 0, m || 0, 0, 0);
      setEndDate(ed);
    }
    setModalVisible(true);
  };

  const handleToggleComplete = async (item: TimeBlock) => {
    try {
      await apiRequest(`/time-blocks/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...item,
          date: item.date ? item.date.slice(0, 10) : selectedDate,
          is_completed: !item.is_completed,
        }),
      });
      await loadBlocks();
    } catch (e) {
      Alert.alert('Error', 'Gagal memperbarui status jadwal.');
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validasi', 'Judul jadwal wajib diisi.');
      return;
    }

    const start_time = formatTime(startDate);
    const end_time = formatTime(endDate);

    try {
      const payload = {
        title: title.trim(),
        category,
        date: selectedDate,
        start_time,
        end_time,
        is_completed: false,
      };

      if (editingId) {
        await apiRequest(`/time-blocks/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/time-blocks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      setModalVisible(false);
      await loadBlocks();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Gagal menyimpan jadwal ke server.');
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
            <Text style={styles.title}>Jadwal</Text>
            <Text style={styles.subtitle}>
              {completedCount}/{filteredBlocks.length} selesai • Geser ke kanan untuk Edit/Hapus
            </Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Date Strip Kalender Horizontal */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
        >
          {dateStrip.map((d) => {
            const active = d.dateStr === selectedDate;
            return (
              <TouchableOpacity
                key={d.dateStr}
                style={[styles.dateChip, active && styles.dateChipActive]}
                onPress={() => setSelectedDate(d.dateStr)}
              >
                <Text style={[styles.dayName, active && styles.dayNameActive]}>
                  {d.isToday ? 'Hari Ini' : d.dayName}
                </Text>
                <Text style={[styles.dayNum, active && styles.dayNumActive]}>
                  {d.dayNum}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {filteredBlocks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Belum ada jadwal di tanggal ini.</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {filteredBlocks.map((item) => {
              const done = Boolean(item.is_completed);
              return (
                <SwipeableRow
                  key={item.id}
                  swipeDirection="right"
                  onEdit={() => openEditModal(item)}
                  onDelete={() => handleDelete(item.id)}
                >
                  <View style={[styles.card, done && styles.cardDone]}>
                    <TouchableOpacity onPress={() => handleToggleComplete(item)}>
                      <Ionicons
                        name={done ? 'checkmark-circle' : 'ellipse-outline'}
                        size={24}
                        color={done ? '#10B981' : '#94A3B8'}
                      />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, done && styles.cardTitleDone]}>
                        {item.title}
                      </Text>
                      <Text style={styles.cardMeta}>
                        {item.start_time?.slice(0, 5)} - {item.end_time?.slice(0, 5)} •{' '}
                        {item.category || 'Lainnya'}
                      </Text>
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
                {editingId ? 'Edit Jadwal' : 'Tambah Jadwal'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Judul Kegiatan</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Meeting Proyek"
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Kategori</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {CATEGORIES.map((cat) => (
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
                  onPress={() => setShowStartPicker(true)}
                >
                  <Ionicons name="time-outline" size={16} color="#2563EB" />
                  <Text style={styles.timeBtnText}>{formatTime(startDate)}</Text>
                </TouchableOpacity>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Selesai</Text>
                <TouchableOpacity
                  style={styles.timeBtn}
                  onPress={() => setShowEndPicker(true)}
                >
                  <Ionicons name="time-outline" size={16} color="#2563EB" />
                  <Text style={styles.timeBtnText}>{formatTime(endDate)}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {showStartPicker && (
              <DateTimePicker
                value={startDate}
                mode="time"
                is24Hour
                onChange={(_e, d) => {
                  setShowStartPicker(false);
                  if (d) setStartDate(d);
                }}
              />
            )}

            {showEndPicker && (
              <DateTimePicker
                value={endDate}
                mode="time"
                is24Hour
                onChange={(_e, d) => {
                  setShowEndPicker(false);
                  if (d) setEndDate(d);
                }}
              />
            )}

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {editingId ? 'Simpan Perubahan' : 'Simpan Jadwal'}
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
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateChip: {
    minWidth: 64,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 2,
  },
  dateChipActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  dayName: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  dayNameActive: { color: '#94A3B8' },
  dayNum: { fontSize: 16, fontWeight: 'bold', color: '#0F172A' },
  dayNumActive: { color: '#FFFFFF' },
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
  cardDone: { opacity: 0.7, backgroundColor: '#F1F5F9' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardTitleDone: { textDecorationLine: 'line-through', color: '#64748B' },
  cardMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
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
    marginTop: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});