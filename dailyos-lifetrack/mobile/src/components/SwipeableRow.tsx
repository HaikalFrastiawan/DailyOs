// src/components/SwipeableRow.tsx
import React, { useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  Text,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SwipeableRowProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Jika true, swipe ke kanan memunculkan tombol Edit & Hapus di kiri */
  swipeDirection?: 'left' | 'right';
}

export default function SwipeableRow({
  children,
  onEdit,
  onDelete,
  swipeDirection = 'left',
}: SwipeableRowProps) {
  const actionCount = (onEdit ? 1 : 0) + (onDelete ? 1 : 0);
  const ACTION_WIDTH = actionCount * 74;

  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);

  const resetPosition = () => {
    isOpen.current = false;
    Animated.spring(translateX, {
      toValue: 0,
      damping: 22,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  };

  const openPosition = () => {
    isOpen.current = true;
    const target = swipeDirection === 'left' ? -ACTION_WIDTH : ACTION_WIDTH;
    Animated.spring(translateX, {
      toValue: target,
      damping: 22,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, gesture) => {
        if (swipeDirection === 'left') {
          const offset = isOpen.current ? -ACTION_WIDTH + gesture.dx : gesture.dx;
          const clamped = Math.min(0, Math.max(-ACTION_WIDTH - 20, offset));
          translateX.setValue(clamped);
        } else {
          const offset = isOpen.current ? ACTION_WIDTH + gesture.dx : gesture.dx;
          const clamped = Math.max(0, Math.min(ACTION_WIDTH + 20, offset));
          translateX.setValue(clamped);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (swipeDirection === 'left') {
          if (gesture.dx < -35 || (isOpen.current && gesture.dx < 20)) {
            openPosition();
          } else {
            resetPosition();
          }
        } else {
          if (gesture.dx > 35 || (isOpen.current && gesture.dx > -20)) {
            openPosition();
          } else {
            resetPosition();
          }
        }
      },
    })
  ).current;

  const handleEdit = () => {
    resetPosition();
    onEdit?.();
  };

  const handleDelete = () => {
    resetPosition();
    onDelete?.();
  };

  return (
    <View style={styles.container}>
      {/* Tombol Aksi di Belakang Kartu */}
      <View
        style={[
          styles.actionsContainer,
          swipeDirection === 'left' ? styles.actionsRight : styles.actionsLeft,
          { width: ACTION_WIDTH },
        ]}
      >
        {onEdit && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={handleEdit}
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        )}

        {onDelete && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={handleDelete}
          >
            <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionText}>Hapus</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Kartu Utama yang Bisa Digeser */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.frontRow,
          { transform: [{ translateX }] },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 14,
  },
  actionsContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  actionsRight: {
    right: 0,
  },
  actionsLeft: {
    left: 0,
  },
  actionBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  editBtn: {
    backgroundColor: '#2563EB',
  },
  deleteBtn: {
    backgroundColor: '#EF4444',
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  frontRow: {
    backgroundColor: 'transparent',
  },
});