// src/app/(tabs)/index.tsx
import { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../../services/api';
import SidebarDrawer from '../../components/SidebarDrawer';

const PROFILE_KEY = '@dailyos_profile';

function formatRupiah(num: number): string {
  return 'Rp' + num.toLocaleString('id-ID');
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export default function HomeScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [userName, setUserName] = useState('DailyOS');
  const [userEmail, setUserEmail] = useState('');
  const [balance, setBalance] = useState(0);
  const [totalBlocks, setTotalBlocks] = useState(0);
  const [completedBlocks, setCompletedBlocks] = useState(0);
  const [totalAssets, setTotalAssets] = useState(0);
  const [totalDocs, setTotalDocs] = useState(0);
  const [isConnected, setIsConnected] = useState(true);

  const openDrawerPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        gesture.x0 < 80 &&
        gesture.dx > 18 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > 35) {
          setDrawerOpen(true);
        }
      },
    })
  ).current;

  const loadDashboard = useCallback(async () => {
    try {
      const savedProfile = await AsyncStorage.getItem(PROFILE_KEY);
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        if (parsed.name) setUserName(parsed.name);
        setUserEmail(parsed.email || '');
      }

      const [txs, blocks, assets, docs] = await Promise.all([
        apiRequest<any[]>('/transactions'),
        apiRequest<any[]>('/time-blocks'),
        apiRequest<any[]>('/assets'),
        apiRequest<any[]>('/documents'),
      ]);

      const income = txs
        .filter((t) => t.type === 'INCOME')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const expense = txs
        .filter((t) => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);

      setBalance(income - expense);
      setTotalBlocks(blocks.length);
      setCompletedBlocks(blocks.filter((b) => Boolean(b.is_completed)).length);
      setTotalAssets(assets.length);
      setTotalDocs(docs.length);
      setIsConnected(true);
    } catch (e) {
      console.log('Dashboard gagal memuat dari backend:', e);
      setIsConnected(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const progressPercent =
    totalBlocks > 0 ? Math.round((completedBlocks / totalBlocks) * 100) : 0;

  return (
    <View style={styles.container} {...openDrawerPan.panHandlers}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header dengan Tombol Sidebar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.menuBtn}
            onPress={() => setDrawerOpen(true)}
          >
            <Ionicons name="menu" size={24} color="#0F172A" />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>
              {getGreeting()}, {userName}
            </Text>
            <Text style={styles.subtitle}>
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: isConnected ? '#D1FAE5' : '#FEE2E2' },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isConnected ? '#10B981' : '#EF4444' },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: isConnected ? '#047857' : '#B91C1C' },
              ]}
            >
              {isConnected ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>

        {/* Kartu Saldo Utama */}
        <TouchableOpacity
          style={styles.balanceCard}
          onPress={() => router.push('/(tabs)/finance')}
        >
          <Text style={styles.balanceLabel}>SALDO BERJALAN</Text>
          <Text style={styles.balanceValue}>{formatRupiah(balance)}</Text>
          <View style={styles.cardFooter}>
            <Text style={styles.cardFooterText}>Lihat detail keuangan</Text>
            <Ionicons name="arrow-forward" size={16} color="#93C5FD" />
          </View>
        </TouchableOpacity>

        {/* Kartu Progres Time Blocking */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/(tabs)/schedule')}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Progres Time Blocking</Text>
            <Text style={styles.percentText}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[styles.progressBarFill, { width: `${progressPercent}%` }]}
            />
          </View>
          <Text style={styles.cardSub}>
            {completedBlocks} dari {totalBlocks} jadwal selesai
          </Text>
        </TouchableOpacity>

        {/* Grid Ringkasan Aset & Dokumen */}
        <View style={styles.gridRow}>
          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => router.push('/(tabs)/assets')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="construct-outline" size={20} color="#2563EB" />
            </View>
            <Text style={styles.gridValue}>{totalAssets}</Text>
            <Text style={styles.gridLabel}>Aset Terdaftar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.gridCard}
            onPress={() => router.push('/(tabs)/assets')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="document-text-outline" size={20} color="#059669" />
            </View>
            <Text style={styles.gridValue}>{totalDocs}</Text>
            <Text style={styles.gridLabel}>Dokumen Vault</Text>
          </TouchableOpacity>
        </View>

        {/* Pintasan ke Weekly Review */}
        <TouchableOpacity
          style={styles.reviewBanner}
          onPress={() => router.push('/(tabs)/review')}
        >
          <Ionicons name="sparkles-outline" size={22} color="#1D4ED8" />
          <View style={{ flex: 1 }}>
            <Text style={styles.reviewTitle}>Waktunya Evaluasi Mingguan</Text>
            <Text style={styles.reviewSub}>
              Catat Wins, Blocker, dan fokus minggu depan
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#1D4ED8" />
        </TouchableOpacity>
      </ScrollView>

      <SidebarDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        userName={userName}
        userEmail={userEmail}
        isConnected={isConnected}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greeting: { fontSize: 19, fontWeight: 'bold', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  balanceCard: {
    backgroundColor: '#0F172A',
    padding: 20,
    borderRadius: 16,
  },
  balanceLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  balanceValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 6,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
  },
  cardFooterText: { fontSize: 12, color: '#93C5FD', fontWeight: '600' },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  percentText: { fontSize: 15, fontWeight: 'bold', color: '#2563EB' },
  progressBarBg: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 4,
  },
  cardSub: { fontSize: 12, color: '#64748B' },
  gridRow: { flexDirection: 'row', gap: 12 },
  gridCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridValue: { fontSize: 22, fontWeight: 'bold', color: '#0F172A' },
  gridLabel: { fontSize: 12, color: '#64748B' },
  reviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 12,
  },
  reviewTitle: { fontSize: 14, fontWeight: '700', color: '#1E40AF' },
  reviewSub: { fontSize: 12, color: '#1D4ED8', marginTop: 2 },
});