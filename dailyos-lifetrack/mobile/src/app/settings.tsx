// src/app/settings.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { useTheme } from '../context/ThemeContext';

const BIOMETRIC_KEY = '@dailyos_biometric_lock';

export default function SettingsScreen() {
  const { isDark, colors, toggleTheme } = useTheme();
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(BIOMETRIC_KEY).then((val) => {
      if (val === 'true') setBiometricEnabled(true);
    });
  }, []);

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (nextValue) {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          'Tidak Tersedia',
          'Perangkat ini belum mengaktifkan sidik jari atau Face ID.'
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verifikasi untuk mengaktifkan Kunci Biometrik',
      });

      if (!result.success) return;
    }

    setBiometricEnabled(nextValue);
    await AsyncStorage.setItem(BIOMETRIC_KEY, String(nextValue));
  };

  const testBiometricNow = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Buka kunci DailyOS',
    });
    if (result.success) {
      Alert.alert('Berhasil', 'Autentikasi biometrik terverifikasi!');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <Text style={[styles.title, { color: colors.text }]}>Pengaturan</Text>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Ionicons name="moon-outline" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                Mode Gelap (Dark Mode)
              </Text>
              <Text style={[styles.desc, { color: colors.subtext }]}>
                Tersimpan otomatis di perangkat
              </Text>
            </View>
          </View>
          <Switch value={isDark} onValueChange={toggleTheme} />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Ionicons
              name="finger-print-outline"
              size={20}
              color={colors.primary}
            />
            <View>
              <Text style={[styles.label, { color: colors.text }]}>
                Kunci Biometrik / Face ID
              </Text>
              <Text style={[styles.desc, { color: colors.subtext }]}>
                Amankan akses aplikasi & keuangan
              </Text>
            </View>
          </View>
          <Switch value={biometricEnabled} onValueChange={handleToggleBiometric} />
        </View>
      </View>

      {biometricEnabled && (
        <TouchableOpacity
          style={[styles.testBtn, { backgroundColor: colors.primary }]}
          onPress={testBiometricNow}
        >
          <Ionicons name="shield-checkmark-outline" size={18} color="#FFFFFF" />
          <Text style={styles.testBtnText}>Uji Kunci Biometrik Sekarang</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
  title: { fontSize: 22, fontWeight: 'bold' },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  label: { fontSize: 14, fontWeight: '700' },
  desc: { fontSize: 12, marginTop: 2 },
  divider: { height: 1 },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  testBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});