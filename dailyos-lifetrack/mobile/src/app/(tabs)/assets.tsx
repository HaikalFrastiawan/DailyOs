// src/app/(tabs)/assets.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  Linking,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { apiRequest } from '../../services/api';

type AssetTab = 'GARAGE' | 'VAULT';

interface AssetItem {
  id: number;
  name: string;
  category: string;
  nextReminder: string;
  notes?: string;
}

interface DocumentItem {
  id: number;
  title: string;
  category: string;
  referenceNumber: string;
  driveLink?: string;
  imageUri?: string;
  expiryDate: string;
}

const ASSETS_STORAGE_KEY = '@dailyos_assets';
const DOCS_STORAGE_KEY = '@dailyos_documents';

const PRESET_CATEGORIES = ['Kendaraan', 'Elektronik', 'Rumah Tangga', 'Kesehatan', 'Lainnya'];

export default function AssetsScreen() {
  const [activeTab, setActiveTab] = useState<AssetTab>('GARAGE');
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);

  // Modal Pengingat Barang
  const [assetModalVisible, setAssetModalVisible] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState('Elektronik');
  const [assetReminder, setAssetReminder] = useState('');
  const [assetNotes, setAssetNotes] = useState('');

  // Modal Vault Dokumen
  const [docModalVisible, setDocModalVisible] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('Penting');
  const [docRef, setDocRef] = useState('');
  const [docLink, setDocLink] = useState('');
  const [docImageUri, setDocImageUri] = useState<string | undefined>(undefined);
  const [docExpiry, setDocExpiry] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [assetsData, docsData] = await Promise.all([
          apiRequest<any[]>('/assets'),
          apiRequest<any[]>('/documents'),
        ]);

        const mappedAssets: AssetItem[] = assetsData.map((a) => ({
          id: a.id,
          name: a.name,
          category: a.type || 'Lainnya',
          nextReminder: a.current_odometer ? `${a.current_odometer} km` : 'Terjadwal',
        }));

        const mappedDocs: DocumentItem[] = docsData.map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          referenceNumber: d.reference_number || '-',
          driveLink: d.file_uri?.startsWith('http') ? d.file_uri : undefined,
          imageUri: d.file_uri && !d.file_uri.startsWith('http') ? d.file_uri : undefined,
          expiryDate: d.expiry_date ? d.expiry_date.slice(0, 10) : 'Tidak ada',
        }));

        setAssets(mappedAssets);
        setDocs(mappedDocs);
        await AsyncStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(mappedAssets));
        await AsyncStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(mappedDocs));
      } catch (e) {
        console.log('Memakai data lokal:', e);
        const savedAssets = await AsyncStorage.getItem(ASSETS_STORAGE_KEY);
        const savedDocs = await AsyncStorage.getItem(DOCS_STORAGE_KEY);
        if (savedAssets) setAssets(JSON.parse(savedAssets));
        if (savedDocs) setDocs(JSON.parse(savedDocs));
      }
    };
    loadData();
  }, []);

  const saveAssets = async (updated: AssetItem[]) => {
    setAssets(updated);
    await AsyncStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(updated));
  };

  const saveDocs = async (updated: DocumentItem[]) => {
    setDocs(updated);
    await AsyncStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(updated));
  };

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled && result.assets.length > 0) {
      setDocImageUri(result.assets[0].uri);
    }
  };

  const handleOpenLink = async (url: string) => {
    const formattedUrl = url.startsWith('http') ? url : `https://${url}`;
    const supported = await Linking.canOpenURL(formattedUrl);
    if (supported) {
      await Linking.openURL(formattedUrl);
    } else {
      Alert.alert('Link tidak valid', 'Pastikan link Google Drive ditulis dengan benar.');
    }
  };

  const handleAddAsset = async () => {
    if (!assetName.trim()) {
      Alert.alert('Nama kosong', 'Isi nama barang / aset terlebih dahulu.');
      return;
    }

    try {
      const created = await apiRequest<any>('/assets', {
        method: 'POST',
        body: JSON.stringify({
          name: assetName.trim(),
          type: assetCategory.trim() || 'OTHER',
          current_odometer: null,
        }),
      });

      const newItem: AssetItem = {
        id: created.id,
        name: created.name,
        category: assetCategory.trim() || 'Lainnya',
        nextReminder: assetReminder.trim() || 'Terjadwal',
        notes: assetNotes.trim() || undefined,
      };

      await saveAssets([newItem, ...assets]);
      setAssetName('');
      setAssetReminder('');
      setAssetNotes('');
      setAssetModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan', 'Periksa koneksi internet kamu.');
      console.log('Error POST asset:', e);
    }
  };

  const handleDeleteAsset = (id: number, name: string) => {
    Alert.alert('Hapus Barang', `Hapus "${name}" dari daftar pengingat?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/assets/${id}`, { method: 'DELETE' });
            await saveAssets(assets.filter((a) => a.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Coba lagi beberapa saat.');
          }
        },
      },
    ]);
  };

  const handleAddDoc = async () => {
    if (!docTitle.trim()) {
      Alert.alert('Judul kosong', 'Isi nama dokumen terlebih dahulu.');
      return;
    }

    const finalUri = docLink.trim() || docImageUri || '';

    try {
      const created = await apiRequest<any>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: docTitle.trim(),
          category: docCategory.trim() || 'Umum',
          reference_number: docRef.trim() || null,
          file_uri: finalUri,
          expiry_date: null,
        }),
      });

      const newDoc: DocumentItem = {
        id: created.id,
        title: created.title,
        category: created.category,
        referenceNumber: created.reference_number || '-',
        driveLink: docLink.trim() || undefined,
        imageUri: docImageUri,
        expiryDate: docExpiry.trim() || 'Tidak ada',
      };

      await saveDocs([newDoc, ...docs]);
      setDocTitle('');
      setDocRef('');
      setDocLink('');
      setDocImageUri(undefined);
      setDocExpiry('');
      setDocModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan', 'Periksa koneksi internet kamu.');
      console.log('Error POST document:', e);
    }
  };

  const handleDeleteDoc = (id: number, title: string) => {
    Alert.alert('Hapus Dokumen', `Hapus "${title}" dari Vault?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/documents/${id}`, { method: 'DELETE' });
            await saveDocs(docs.filter((d) => d.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Coba lagi beberapa saat.');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'GARAGE' && styles.segmentActive]}
          onPress={() => setActiveTab('GARAGE')}
        >
          <Ionicons
            name="notifications-outline"
            size={16}
            color={activeTab === 'GARAGE' ? '#2563EB' : '#64748B'}
          />
          <Text style={[styles.segmentText, activeTab === 'GARAGE' && styles.segmentTextActive]}>
            Pengingat Barang
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'VAULT' && styles.segmentActive]}
          onPress={() => setActiveTab('VAULT')}
        >
          <Ionicons
            name="folder-open-outline"
            size={16}
            color={activeTab === 'VAULT' ? '#2563EB' : '#64748B'}
          />
          <Text style={[styles.segmentText, activeTab === 'VAULT' && styles.segmentTextActive]}>
            Vault Dokumen
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {activeTab === 'GARAGE' ? (
          <>
            <View style={styles.headerRow}>
              <Text style={styles.sectionTitle}>Barang & Perawatan ({assets.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setAssetModalVisible(true)}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Barang</Text>
              </TouchableOpacity>
            </View>

            {assets.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.iconBox}>
                  <Ionicons name="cube-outline" size={22} color="#2563EB" />
                </View>
                <View style={styles.info}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardSub}>{item.category}</Text>
                  <Text style={styles.metaText}>Pengingat: {item.nextReminder}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteAsset(item.id, item.name)}
                  style={styles.deleteBtn}
                >
                  <Ionicons name="trash-outline" size={18} color="#94A3B8" />
                </TouchableOpacity>
              </View>
            ))}
          </>
        ) : (
          <>
            <View style={styles.headerRow}>
              <Text style={styles.sectionTitle}>Dokumen Penting ({docs.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setDocModalVisible(true)}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Dokumen</Text>
              </TouchableOpacity>
            </View>

            {docs.map((doc) => (
              <View key={doc.id} style={styles.docCard}>
                <View style={styles.docTopRow}>
                  {doc.imageUri ? (
                    <Image source={{ uri: doc.imageUri }} style={styles.docThumbnail} />
                  ) : (
                    <View style={[styles.iconBox, { backgroundColor: '#D1FAE5' }]}>
                      <Ionicons name="document-text-outline" size={22} color="#059669" />
                    </View>
                  )}
                  <View style={styles.info}>
                    <Text style={styles.cardTitle}>{doc.title}</Text>
                    <Text style={styles.cardSub}>
                      {doc.category} • Ref: {doc.referenceNumber}
                    </Text>
                    <Text style={styles.expiryText}>Kedaluwarsa: {doc.expiryDate}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteDoc(doc.id, doc.title)}
                    style={styles.deleteBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                {doc.driveLink ? (
                  <TouchableOpacity
                    style={styles.openLinkBtn}
                    onPress={() => handleOpenLink(doc.driveLink!)}
                  >
                    <Ionicons name="open-outline" size={16} color="#2563EB" />
                    <Text style={styles.openLinkText}>Buka Dokumen / Google Drive</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Modal Tambah Barang */}
      <Modal visible={assetModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tambah Pengingat Barang</Text>
              <TouchableOpacity onPress={() => setAssetModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Nama Barang</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Filter Air / AC Kamar / Motor"
              value={assetName}
              onChangeText={setAssetName}
            />

            <Text style={styles.inputLabel}>Kategori (Pilih atau ketik sendiri)</Text>
            <View style={styles.chipWrap}>
              {PRESET_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.typeChip, assetCategory === cat && styles.typeChipActive]}
                  onPress={() => setAssetCategory(cat)}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      assetCategory === cat && styles.typeChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Atau ketik kategori kustom..."
              value={assetCategory}
              onChangeText={setAssetCategory}
            />

            <Text style={styles.inputLabel}>Jadwal / Pengingat</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Cuci AC setiap 3 bulan"
              value={assetReminder}
              onChangeText={setAssetReminder}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setAssetModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleAddAsset}
              >
                <Text style={styles.saveBtnText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Tambah Dokumen */}
      <Modal visible={docModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tambah Dokumen</Text>
              <TouchableOpacity onPress={() => setDocModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Judul Dokumen</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Scan KTP / Nota Garansi Laptop"
              value={docTitle}
              onChangeText={setDocTitle}
            />

            <Text style={styles.inputLabel}>Link Google Drive / URL (Opsional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://drive.google.com/..."
              autoCapitalize="none"
              value={docLink}
              onChangeText={setDocLink}
            />

            <TouchableOpacity style={styles.uploadPhotoBtn} onPress={handlePickImage}>
              <Ionicons name="image-outline" size={18} color="#2563EB" />
              <Text style={styles.uploadPhotoText}>
                {docImageUri ? 'Foto Terpilih (Ganti)' : 'Lampirkan Foto dari Galeri'}
              </Text>
            </TouchableOpacity>

            <View style={styles.rowInputs}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Kategori</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Garansi / Pribadi"
                  value={docCategory}
                  onChangeText={setDocCategory}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Kedaluwarsa</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Contoh: Des 2027"
                  value={docExpiry}
                  onChangeText={setDocExpiry}
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setDocModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleAddDoc}
              >
                <Text style={styles.saveBtnText}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    margin: 16,
    marginBottom: 4,
    borderRadius: 12,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
  },
  segmentActive: { backgroundColor: '#FFFFFF' },
  segmentText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  segmentTextActive: { color: '#2563EB' },
  content: { padding: 16, gap: 12 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 4,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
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
  docCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  docTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  docThumbnail: { width: 46, height: 46, borderRadius: 10 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: { flex: 1, gap: 2 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  cardSub: { fontSize: 12, color: '#475569' },
  metaText: { fontSize: 11, color: '#2563EB', fontWeight: '600' },
  expiryText: { fontSize: 11, fontWeight: '600', color: '#B45309' },
  deleteBtn: { padding: 6 },
  openLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  openLinkText: { color: '#2563EB', fontWeight: '600', fontSize: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  typeChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  typeChipText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  typeChipTextActive: { color: '#FFFFFF' },
  uploadPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderStyle: 'dashed',
    backgroundColor: '#EFF6FF',
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  uploadPhotoText: { color: '#2563EB', fontWeight: '600', fontSize: 13 },
  rowInputs: { flexDirection: 'row', gap: 10 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '600' },
  saveBtn: { backgroundColor: '#2563EB' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700' },
});