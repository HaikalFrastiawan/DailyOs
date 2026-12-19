// src/components/SidebarDrawer.tsx
import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.78, 300);

interface SidebarDrawerProps {
  visible: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
  isConnected: boolean;
}

export default function SidebarDrawer({
  visible,
  onClose,
  userName,
  userEmail,
  isConnected,
}: SidebarDrawerProps) {
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(-DRAWER_WIDTH);
      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        mass: 0.8,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  const handleClose = (afterClose?: () => void) => {
    Animated.timing(slideAnim, {
      toValue: -DRAWER_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
      if (afterClose) {
        setTimeout(afterClose, 40);
      }
    });
  };

  // Swipe ke kiri yang lebih responsif dan mulus
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        gesture.dx < -6 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gesture) => {
        if (gesture.dx < 0) {
          slideAnim.setValue(Math.max(gesture.dx, -DRAWER_WIDTH));
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx < -35 || gesture.vx < -0.25) {
          handleClose();
        } else {
          Animated.spring(slideAnim, {
            toValue: 0,
            damping: 22,
            stiffness: 240,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const navigateTo = (
    path:
      | '/profile'
      | '/settings'
      | '/(tabs)/schedule'
      | '/(tabs)/finance'
      | '/(tabs)/assets'
  ) => {
    handleClose(() => {
      router.push(path);
    });
  };

  const initial = userName?.trim()
    ? userName.trim().charAt(0).toUpperCase()
    : 'D';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={() => handleClose()}
    >
      <View style={styles.overlay}>
        {/* Ketuk area gelap untuk menutup */}
        <TouchableWithoutFeedback onPress={() => handleClose()}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        {/* Panel Sidebar */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.drawer,
            { transform: [{ translateX: slideAnim }] },
          ]}
        >
          {/* Header Profil */}
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initial}</Text>
            </View>
            <Text style={styles.userName} numberOfLines={1}>
              {userName || 'Pengguna DailyOS'}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {userEmail || 'Personal Productivity Workspace'}
            </Text>

            <View
              style={[
                styles.statusPill,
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
                {isConnected ? 'Server Terhubung' : 'Mode Offline'}
              </Text>
            </View>
          </View>

          {/* Menu Navigasi */}
          <View style={styles.menuList}>
            <Text style={styles.sectionLabel}>AKUN & APLIKASI</Text>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => navigateTo('/profile')}
            >
              <Ionicons name="person-outline" size={20} color="#334155" />
              <Text style={styles.menuText}>Profil Saya</Text>
              <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => navigateTo('/settings')}
            >
              <Ionicons name="settings-outline" size={20} color="#334155" />
              <Text style={styles.menuText}>Pengaturan</Text>
              <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
            </TouchableOpacity>

            <Text style={[styles.sectionLabel, { marginTop: 18 }]}>
              PINTASAN TAB
            </Text>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => navigateTo('/(tabs)/schedule')}
            >
              <Ionicons name="calendar-outline" size={20} color="#334155" />
              <Text style={styles.menuText}>Jadwal & Time Block</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => navigateTo('/(tabs)/finance')}
            >
              <Ionicons name="wallet-outline" size={20} color="#334155" />
              <Text style={styles.menuText}>Keuangan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              activeOpacity={0.7}
              onPress={() => navigateTo('/(tabs)/assets')}
            >
              <Ionicons name="folder-open-outline" size={20} color="#334155" />
              <Text style={styles.menuText}>Aset & Vault</Text>
            </TouchableOpacity>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.versionText}>DailyOS / LifeTrack v1.0.0</Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row' },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  drawer: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: '#FFFFFF',
    paddingTop: 56,
    paddingHorizontal: 18,
    paddingBottom: 24,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  profileHeader: {
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 18,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  userName: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  userEmail: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusPill: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 10,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  menuList: { flex: 1, marginTop: 18, gap: 4 },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 12,
  },
  menuText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#1E293B' },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 14,
  },
  versionText: { fontSize: 12, color: '#94A3B8', textAlign: 'center' },
});