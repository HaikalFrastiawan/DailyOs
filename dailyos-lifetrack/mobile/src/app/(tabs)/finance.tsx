import { View, Text, StyleSheet } from 'react-native';

export default function FinanceScreen() {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>Finance Tracker</Text>
      <Text style={styles.sub}>Catat & pantau pemasukan/pengeluaran</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  sub: { fontSize: 14, color: '#64748B', marginTop: 4 },
});