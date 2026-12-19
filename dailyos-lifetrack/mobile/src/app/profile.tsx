// src/app/profile.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, useRouter } from 'expo-router';

const PROFILE_KEY = '@dailyos_profile';

export default function ProfileScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [monthlyBudget, setMonthlyBudget] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      const saved = await AsyncStorage.getItem(PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setName(parsed.name || '');
        setEmail(parsed.email || '');
        setMonthlyBudget(parsed.monthlyBudget || '');
      }
    };
    loadProfile();
  }, []);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Nama kosong', 'Masukkan nama panggilan kamu.');
      return;
    }

    await AsyncStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        monthlyBudget: monthlyBudget.trim(),
      })
    );

    Alert.alert('Tersimpan', 'Profil berhasil diperbarui.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  const initial = name.trim() ? name.trim().charAt(0).toUpperCase() : 'D';

  return (
    <>
      <Stack.Screen options={{ title: 'Profil Saya', headerBackTitle: 'Kembali' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <Text style={styles.helperText}>Inisial otomatis dari nama kamu</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Nama Panggilan</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Budi"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Email / Catatan Singkat (Opsional)</Text>
          <TextInput
            style={styles.input}
            placeholder="contoh@email.com"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Target Budget Bulanan (Opsional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: 2500000"
            keyboardType="number-pad"
            value={monthlyBudget}
            onChangeText={setMonthlyBudget}
          />
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Simpan Profil</Text>
        </TouchableOpacity>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 16 },
  avatarSection: { alignItems: 'center', paddingVertical: 12 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: '#FFFFFF' },
  helperText: { fontSize: 12, color: '#64748B', marginTop: 8 },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  label: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
}); 