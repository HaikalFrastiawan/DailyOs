import { View, Text, StyleSheet } from 'react-native';

export default function ReviewScreen() {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>Weekly Review</Text>
      <Text style={styles.sub}>Ringkasan mingguan & refleksi</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  sub: { fontSize: 14, color: '#64748B', marginTop: 4 },
});