// src/app/(tabs)/assets.tsx
import { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { apiRequest } from '../../services/api';
import SwipeableRow from '../../components/SwipeableRow';

interface VaultItem {
  id: number;
  name?: string;
  title?: string;
  category?: string;
  notes?: string;
  link_url?: string;
}

const CATEGORIES = ['Elektronik', 'Kendaraan', 'Dokumen', 'Garansi', 'Lainnya'];
const FILTER_CATEGORIES = ['Semua', ...CATEGORIES];

export default function AssetsScreen() {
  const [activeTab, setActiveTab] = useState<'assets' | 'documents'>('assets');
  const [assets, setAssets] = useState<VaultItem[]>([]);
  const [docs, setDocs] = useState<VaultItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Semua');

  // Modal Tambah / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Elektronik');
  const [notes, setNotes] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [assetList, docList] = await Promise.all([
        apiRequest<VaultItem[]>('/assets'),
        apiRequest<VaultItem[]>('/documents'),
      ]);
      setAssets(assetList);
      setDocs(docList);
    } catch (e) {
      console.log('Gagal memuat data assets/vault:', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setCategory(activeTab === 'assets' ? 'Elektronik' : 'Dokumen');
    setNotes('');
    setLinkUrl('');
    setModalVisible(true);
  };

  const openEditModal = (item: VaultItem) => {
    setEditingId(item.id);
    setName(item.name || item.title || '');
    setCategory(item.category || 'Lainnya');
    setNotes(item.notes || '');
    setLinkUrl(item.link_url || '');
    setModalVisible(true);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setLinkUrl(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validasi', 'Nama/Judul wajib diisi.');
      return;
    }

    const endpoint = activeTab === 'assets' ? '/assets' : '/documents';
    const payload =
      activeTab === 'assets'
        ? { name: name.trim(), category, notes: notes.trim(), link_url: linkUrl.trim() }
        : { title: name.trim(), category, notes: notes.trim(), link_url: linkUrl.trim() };

    try {
      if (editingId) {
        await apiRequest(`${endpoint}/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest(endpoint, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalVisible(false);
      await loadData();
    } catch (e) {
      Alert.alert('Error', 'Gagal menyimpan data ke server.');
    }
  };

  const handleDelete = (id: number) => {
    const endpoint = activeTab === 'assets' ? '/assets' : '/documents';
    Alert.alert('Hapus Item', 'Yakin ingin menghapus item ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
            await loadData();
          } catch (e) {
            Alert.alert('Error', 'Gagal menghapus item.');
          }
        },
      },
    ]);
  };

  const currentList = useMemo(() => {
    const source = activeTab === 'assets' ? assets : docs;
    return source.filter((item) => {
      const label = (item.name || item.title || '').toLowerCase();
      const notesText = (item.notes || '').toLowerCase();
      const cat = item.category || 'Lainnya';

      const matchCat = selectedFilter === 'Semua' || cat === selectedFilter;
      const matchSearch =
        !searchQuery.trim() ||
        label.includes(searchQuery.trim().toLowerCase()) ||
        notesText.includes(searchQuery.trim().toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeTab, assets, docs, selectedFilter, searchQuery]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Aset & Vault</Text>
            <Text style={styles.subtitle}>
              Geser item ke kanan untuk Edit atau Hapus
            </Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.tabSwitch}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'assets' && styles.tabBtnActive,
            ]}
            onPress={() => setActiveTab('assets')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'assets' && styles.tabTextActive,
              ]}
            >
              Aset ({assets.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'documents' && styles.tabBtnActive,
            ]}
            onPress={() => setActiveTab('documents')}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'documents' && styles.tabTextActive,
              ]}
            >
              Dokumen ({docs.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari aset, dokumen, atau catatan..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Filter Kategori Horizontal */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {FILTER_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catChip,
                selectedFilter === cat && styles.catChipActive,
              ]}
              onPress={() => setSelectedFilter(cat)}
            >
              <Text
                style={[
                  styles.catChipText,
                  selectedFilter === cat && styles.catChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {currentList.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="folder-open-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyText}>Tidak ada data yang cocok.</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {currentList.map((item) => (
              <SwipeableRow
                key={item.id}
                swipeDirection="right"
                onEdit={() => openEditModal(item)}
                onDelete={() => handleDelete(item.id)}
              >
                <View style={styles.card}>
                  <View style={styles.iconBox}>
                    <Ionicons
                      name={
                        activeTab === 'assets'
                          ? 'construct-outline'
                          : 'document-text-outline'
                      }
                      size={20}
                      color="#2563EB"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {item.name || item.title}
                    </Text>
                    <Text style={styles.cardMeta}>
                      {item.category || 'Umum'}
                      {item.notes ? ` • ${item.notes}` : ''}
                    </Text>
                  </View>
                  {item.link_url ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(item.link_url!)}
                    >
                      <Ionicons name="open-outline" size={20} color="#2563EB" />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </SwipeableRow>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal Tambah / Edit */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Item' : 'Tambah Item Baru'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>
              {activeTab === 'assets' ? 'Nama Aset' : 'Judul Dokumen'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan nama/judul..."
              placeholderTextColor="#94A3B8"
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Kategori</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.catChip,
                    category === cat && styles.catChipActive,
                  ]}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      category === cat && styles.catChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>Catatan</Text>
            <TextInput
              style={styles.input}
              placeholder="Opsional..."
              placeholderTextColor="#94A3B8"
              value={notes}
              onChangeText={setNotes}
            />

            <Text style={styles.label}>Link Google Drive / Foto</Text>
            <View style={styles.linkRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="https://drive.google.com/..."
                placeholderTextColor="#94A3B8"
                value={linkUrl}
                onChangeText={setLinkUrl}
              />
              <TouchableOpacity style={styles.pickBtn} onPress={pickImage}>
                <Ionicons name="image-outline" size={20} color="#2563EB" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>
                {editingId ? 'Simpan Perubahan' : 'Simpan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: 16, gap: 14 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#0F172A', fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    gap: 6,
  },
  emptyText: { fontSize: 14, fontWeight: '600', color: '#64748B' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: 'bold', color: '#0F172A' },
  label: { fontSize: 12, fontWeight: '700', color: '#475569', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  catChipTextActive: { color: '#FFFFFF' },
  linkRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pickBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});