// src/app/settings.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  requestNotificationPermission,
  scheduleWeeklyReviewReminder,
  cancelAllReminders,
  sendTestNotification,
} from '../services/notifications';

const SETTINGS_KEY = '@dailyos_settings';

export default function SettingsScreen() {
  const router = useRouter();
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [compactMode, setCompactMode] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const saved = await AsyncStorage.getItem(SETTINGS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setNotifEnabled(parsed.notifEnabled ?? true);
          setCompactMode(parsed.compactMode ?? false);
        }
      } catch (e) {
        console.log('Gagal memuat pengaturan:', e);
      }
    };
    loadSettings();
  }, []);

  const saveSettings = async (next: {
    notifEnabled: boolean;
    compactMode: boolean;
  }) => {
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (e) {
      console.log('Gagal menyimpan pengaturan:', e);
    }
  };

  const toggleNotif = async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Izin Ditolak',
          'Aktifkan izin notifikasi untuk Expo Go di pengaturan HP kamu terlebih dahulu.'
        );
        return;
      }
      await scheduleWeeklyReviewReminder();
      setNotifEnabled(true);
      saveSettings({ notifEnabled: true, compactMode });
      Alert.alert(
        'Pengingat Aktif',
        'Pengingat evaluasi mingguan dijadwalkan setiap Minggu jam 20:00.'
      );
    } else {
      await cancelAllReminders();
      setNotifEnabled(false);
      saveSettings({ notifEnabled: false, compactMode });
    }
  };

  const toggleCompact = (value: boolean) => {
    setCompactMode(value);
    saveSettings({ notifEnabled, compactMode: value });
  };

  const handleTestNotif = async () => {
    const granted = await requestNotificationPermission();
    if (!granted) {
      Alert.alert(
        'Izin Diperlukan',
        'Izinkan notifikasi terlebih dahulu untuk mencoba fitur ini.'
      );
      return;
    }
    await sendTestNotification();
    Alert.alert('Terkirim', 'Notifikasi tes akan muncul dalam 3 detik.');
  };

  const handleClearCache = () => {
    Alert.alert(
      'Reset Pengaturan Lokal',
      'Apakah kamu yakin ingin menghapus pengaturan lokal aplikasi? Data di MySQL tidak akan terhapus.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await cancelAllReminders();
            await AsyncStorage.removeItem(SETTINGS_KEY);
            setNotifEnabled(true);
            setCompactMode(false);
            Alert.alert('Berhasil', 'Pengaturan lokal telah direset.');
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header dengan Tombol Kembali */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(tabs)')
          }
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pengaturan</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>PREFERENSI</Text>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Notifikasi Pengingat</Text>
              <Text style={styles.rowSub}>
                Pengingat jadwal & evaluasi mingguan (Minggu 20:00)
              </Text>
            </View>
            <Switch value={notifEnabled} onValueChange={toggleNotif} />
          </View>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.actionRow} onPress={handleTestNotif}>
            <Ionicons name="notifications-outline" size={20} color="#2563EB" />
            <Text style={[styles.rowTitle, { color: '#2563EB' }]}>
              Kirim Notifikasi Tes (3 detik)
            </Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Tampilan Ringkas</Text>
              <Text style={styles.rowSub}>
                Kurangi jarak antar kartu di halaman Home
              </Text>
            </View>
            <Switch value={compactMode} onValueChange={toggleCompact} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>DATA & SISTEM</Text>

          <TouchableOpacity style={styles.actionRow} onPress={handleClearCache}>
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
            <Text style={[styles.rowTitle, { color: '#EF4444' }]}>
              Reset Pengaturan Lokal
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>DailyOS / LifeTrack v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  content: { padding: 16, gap: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#0F172A' },
  rowSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#E2E8F0' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 8,
  },
});