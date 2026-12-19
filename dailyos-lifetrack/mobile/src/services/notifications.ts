// src/services/notifications.ts
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Agar notifikasi tetap muncul meski aplikasi sedang dibuka
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// 1. Minta izin notifikasi dari pengguna
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'DailyOS Pengingat',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

// 2. Jadwalkan notifikasi tes cepat (muncul dalam 3 detik)
export async function sendTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'DailyOS Pengingat Aktif! 🚀',
      body: 'Notifikasi lokal sudah berhasil terhubung di perangkat kamu.',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
    },
  });
}

// 3. Jadwalkan pengingat mingguan (setiap Minggu jam 20:00)
export async function scheduleWeeklyReviewReminder() {
  // Hapus pengingat lama yang sejenis agar tidak dobel
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const item of scheduled) {
    if (item.content.data?.type === 'weekly_review') {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Waktunya Evaluasi Mingguan ✨',
      body: 'Yuk luangkan 5 menit untuk mencatat Wins, Blocker, dan fokus minggu depan.',
      data: { type: 'weekly_review' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 1, // 1 = Minggu
      hour: 20,
      minute: 0,
    },
  });
}

// 4. Batalkan semua notifikasi terjadwal
export async function cancelAllReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}