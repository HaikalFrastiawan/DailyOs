// src/app/_layout.tsx
import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { ThemeProvider } from '../context/ThemeContext';

const BIOMETRIC_KEY = '@dailyos_biometric_lock';

function AppLockGate({ children }: { children: React.ReactNode }) {
  const [locked, setLocked] = useState(false);
  const [checked, setChecked] = useState(false);

  const unlock = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Buka DailyOS dengan Face ID / Biometrik',
      fallbackLabel: 'Gunakan PIN Perangkat',
      disableDeviceFallback: false,
    });
    if (result.success) {
      setLocked(false);
    }
  };

  useEffect(() => {
    (async () => {
      const enabled = await AsyncStorage.getItem(BIOMETRIC_KEY);
      if (enabled === 'true') {
        setLocked(true);
        await unlock();
      }
      setChecked(true);
    })();
  }, []);

  if (!checked) return null;

  if (locked) {
    return (
      <View style={styles.lockContainer}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed-outline" size={40} color="#3B82F6" />
        </View>
        <Text style={styles.lockTitle}>DailyOS Terkunci</Text>
        <Text style={styles.lockSubtitle}>
          Verifikasi dengan Face ID atau Biometrik untuk melanjutkan
        </Text>
        <TouchableOpacity style={styles.unlockBtn} onPress={unlock}>
          <Ionicons name="scan-outline" size={20} color="#FFFFFF" />
          <Text style={styles.unlockBtnText}>Buka Kunci</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppLockGate>
        <Stack screenOptions={{ headerShown: false }} />
      </AppLockGate>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  lockContainer: {
    flex: 1,
    backgroundColor: '#020617',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  lockTitle: { fontSize: 22, fontWeight: 'bold', color: '#F8FAFC' },
  lockSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 12,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  unlockBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});