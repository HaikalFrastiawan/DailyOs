import { View, Text, StyleSheet } from 'react-native';

export default function AssetsScreen() {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>Garasi & Vault Dokumen</Text>
      <Text style={styles.sub}>Pengingat servis & dokumen penting</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  sub: { fontSize: 14, color: '#64748B', marginTop: 4 },
});