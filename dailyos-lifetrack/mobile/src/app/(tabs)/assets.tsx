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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../../services/api';

type AssetTab = 'GARAGE' | 'VAULT';
type AssetType = 'VEHICLE' | 'ELECTRONIC' | 'OTHER';

interface AssetItem {
  id: number;
  name: string;
  type: AssetType;
  nextService: string;
  odometer?: string;
}

interface DocumentItem {
  id: number;
  title: string;
  category: string;
  referenceNumber: string;
  expiryDate: string;
}

const ASSETS_STORAGE_KEY = '@dailyos_assets';
const DOCS_STORAGE_KEY = '@dailyos_documents';

export default function AssetsScreen() {
  const [activeTab, setActiveTab] = useState<AssetTab>('GARAGE');
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);

  const [assetModalVisible, setAssetModalVisible] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('VEHICLE');
  const [assetOdometer, setAssetOdometer] = useState('');
  const [assetNextService, setAssetNextService] = useState('');

  const [docModalVisible, setDocModalVisible] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('');
  const [docRef, setDocRef] = useState('');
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
          type: a.type,
          odometer: a.current_odometer ? `${a.current_odometer} km` : undefined,
          nextService: 'Terjadwal',
        }));

        const mappedDocs: DocumentItem[] = docsData.map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          referenceNumber: d.reference_number || '-',
          expiryDate: d.expiry_date ? d.expiry_date.slice(0, 10) : 'Tidak ada',
        }));

        setAssets(mappedAssets);
        setDocs(mappedDocs);
        await AsyncStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(mappedAssets));
        await AsyncStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(mappedDocs));
      } catch (e) {
        console.log('Backend belum terjangkau, memakai data lokal:', e);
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
    try {
      await AsyncStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log('Gagal menyimpan aset:', e);
    }
  };

  const saveDocs = async (updated: DocumentItem[]) => {
    setDocs(updated);
    try {
      await AsyncStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log('Gagal menyimpan dokumen:', e);
    }
  };

  const handleAddAsset = async () => {
    if (!assetName.trim()) {
      Alert.alert('Input kurang', 'Isi nama aset terlebih dahulu.');
      return;
    }

    try {
      const odoNumber = assetOdometer ? parseInt(assetOdometer.replace(/[^0-9]/g, ''), 10) : null;
      const created = await apiRequest<any>('/assets', {
        method: 'POST',
        body: JSON.stringify({
          name: assetName.trim(),
          type: assetType,
          current_odometer: assetType === 'VEHICLE' && odoNumber ? odoNumber : null,
        }),
      });

      const newItem: AssetItem = {
        id: created.id,
        name: created.name,
        type: created.type,
        odometer: created.current_odometer ? `${created.current_odometer} km` : undefined,
        nextService: assetNextService.trim() || 'Terjadwal',
      };

      await saveAssets([newItem, ...assets]);
      setAssetName('');
      setAssetOdometer('');
      setAssetNextService('');
      setAssetModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan aset', 'Pastikan backend Express sedang berjalan.');
      console.log('Error POST asset:', e);
    }
  };

  const handleDeleteAsset = (id: number) => {
    Alert.alert('Hapus Aset', 'Yakin ingin menghapus aset ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/assets/${id}`, { method: 'DELETE' });
            await saveAssets(assets.filter((a) => a.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Tidak dapat terhubung ke server.');
          }
        },
      },
    ]);
  };

  const handleAddDoc = async () => {
    if (!docTitle.trim()) {
      Alert.alert('Input kurang', 'Isi judul dokumen terlebih dahulu.');
      return;
    }

    try {
      const created = await apiRequest<any>('/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: docTitle.trim(),
          category: docCategory.trim() || 'Umum',
          reference_number: docRef.trim() || null,
          file_uri: '',
          expiry_date: null,
        }),
      });

      const newDoc: DocumentItem = {
        id: created.id,
        title: created.title,
        category: created.category,
        referenceNumber: created.reference_number || '-',
        expiryDate: docExpiry.trim() || 'Tidak ada',
      };

      await saveDocs([newDoc, ...docs]);
      setDocTitle('');
      setDocCategory('');
      setDocRef('');
      setDocExpiry('');
      setDocModalVisible(false);
    } catch (e) {
      Alert.alert('Gagal menyimpan dokumen', 'Pastikan backend Express sedang berjalan.');
      console.log('Error POST document:', e);
    }
  };

  const handleDeleteDoc = (id: number) => {
    Alert.alert('Hapus Dokumen', 'Yakin ingin menghapus dokumen ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await apiRequest(`/documents/${id}`, { method: 'DELETE' });
            await saveDocs(docs.filter((d) => d.id !== id));
          } catch (e) {
            Alert.alert('Gagal menghapus', 'Tidak dapat terhubung ke server.');
          }
        },
      },
    ]);
  };

  const getAssetIcon = (type: AssetType) => {
    if (type === 'VEHICLE') return 'bicycle-outline';
    if (type === 'ELECTRONIC') return 'laptop-outline';
    return 'cube-outline';
  };

  return (
    <View style={styles.container}>
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'GARAGE' && styles.segmentActive]}
          onPress={() => setActiveTab('GARAGE')}
        >
          <Ionicons
            name="construct-outline"
            size={16}
            color={activeTab === 'GARAGE' ? '#2563EB' : '#64748B'}
          />
          <Text style={[styles.segmentText, activeTab === 'GARAGE' && styles.segmentTextActive]}>
            Garasi & Servis
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === 'VAULT' && styles.segmentActive]}
          onPress={() => setActiveTab('VAULT')}
        >
          <Ionicons
            name="shield-checkmark-outline"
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
              <Text style={styles.sectionTitle}>Daftar Aset ({assets.length})</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setAssetModalVisible(true)}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Aset</Text>
              </TouchableOpacity>
            </View>

            {assets.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.card}
                onLongPress={() => handleDeleteAsset(item.id)}
              >
                <View style={styles.iconBox}>
                  <Ionicons name={getAssetIcon(item.type)} size={22} color="#2563EB" />
                </View>
                <View style={styles.info}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardSub}>Servis: {item.nextService}</Text>
                  {item.odometer ? (
                    <Text style={styles.metaText}>Odometer: {item.odometer}</Text>
                  ) : null}
                </View>
              </TouchableOpacity>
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
              <TouchableOpacity
                key={doc.id}
                style={styles.card}
                onLongPress={() => handleDeleteDoc(doc.id)}
              >
                <View style={[styles.iconBox, { backgroundColor: '#D1FAE5' }]}>
                  <Ionicons name="document-text-outline" size={22} color="#059669" />
                </View>
                <View style={styles.info}>
                  <Text style={styles.cardTitle}>{doc.title}</Text>
                  <Text style={styles.cardSub}>
                    {doc.category} • Ref: {doc.referenceNumber}
                  </Text>
                  <Text style={styles.expiryText}>Kedaluwarsa: {doc.expiryDate}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
        <Text style={styles.hintText}>Tekan & tahan item untuk menghapus</Text>
      </ScrollView>

      <Modal visible={assetModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Tambah Aset / Pengingat Servis</Text>

            <Text style={styles.inputLabel}>Nama Aset</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: AC Kamar / Motor"
              value={assetName}
              onChangeText={setAssetName}
            />

            <Text style={styles.inputLabel}>Jenis Aset</Text>
            <View style={styles.typeRow}>
              {(['VEHICLE', 'ELECTRONIC', 'OTHER'] as AssetType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, assetType === t && styles.typeChipActive]}
                  onPress={() => setAssetType(t)}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      assetType === t && styles.typeChipTextActive,
                    ]}
                  >
                    {t === 'VEHICLE' ? 'Kendaraan' : t === 'ELECTRONIC' ? 'Elektronik' : 'Lainnya'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {assetType === 'VEHICLE' && (
              <>
                <Text style={styles.inputLabel}>Odometer Saat Ini (Opsional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Contoh: 12500"
                  keyboardType="numeric"
                  value={assetOdometer}
                  onChangeText={setAssetOdometer}
                />
              </>
            )}

            <Text style={styles.inputLabel}>Jadwal Servis Berikutnya (Opsional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: 3 bulan lagi / 2.000 km lagi"
              value={assetNextService}
              onChangeText={setAssetNextService}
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

      <Modal visible={docModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Tambah Dokumen Penting</Text>

            <Text style={styles.inputLabel}>Judul Dokumen</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Nota Garansi Laptop"
              value={docTitle}
              onChangeText={setDocTitle}
            />

            <Text style={styles.inputLabel}>Kategori</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Garansi / Kendaraan / Identitas"
              value={docCategory}
              onChangeText={setDocCategory}
            />

            <Text style={styles.inputLabel}>Nomor Referensi</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: INV-2026-001"
              value={docRef}
              onChangeText={setDocRef}
            />

            <Text style={styles.inputLabel}>Tanggal Kedaluwarsa</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: 12 Des 2027"
              value={docExpiry}
              onChangeText={setDocExpiry}
            />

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
    marginBottom: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 8,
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
  metaText: { fontSize: 11, color: '#64748B' },
  expiryText: { fontSize: 11, fontWeight: '600', color: '#B45309', marginTop: 2 },
  hintText: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 6 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 8,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  typeChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  typeChipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  typeChipTextActive: { color: '#FFFFFF' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  modalBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F1F5F9' },
  cancelBtnText: { color: '#475569', fontWeight: '600' },
  saveBtn: { backgroundColor: '#2563EB' },
  saveBtnText: { color: '#FFFFFF', fontWeight: '600' },
});