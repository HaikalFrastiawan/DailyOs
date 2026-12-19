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

type AssetTab = 'GARAGE' | 'VAULT';
type AssetType = 'VEHICLE' | 'ELECTRONIC' | 'OTHER';

interface AssetItem {
  id: number;
  name: string;
  type: AssetType;
  nextService: string;
  odometer?: string;
  notes?: string;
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

const INITIAL_ASSETS: AssetItem[] = [
  {
    id: 1,
    name: 'Motor Honda Vario 160',
    type: 'VEHICLE',
    nextService: '450 km lagi (Ganti Oli)',
    odometer: '12.550 km',
    notes: 'Rutin tiap 2.000 km',
  },
  {
    id: 2,
    name: 'Laptop Kerja / Kuliah',
    type: 'ELECTRONIC',
    nextService: '2 bulan lagi (Cleaning Fan & Thermal Paste)',
    notes: 'Servis tiap 12 bulan',
  },
];

const INITIAL_DOCS: DocumentItem[] = [
  {
    id: 1,
    title: 'STNK Motor Vario',
    category: 'Kendaraan',
    referenceNumber: 'B 1234 XYZ',
    expiryDate: '5 hari lagi',
  },
  {
    id: 2,
    title: 'SIM C',
    category: 'Identitas',
    referenceNumber: '9901-XXXX-XXXX',
    expiryDate: '12 Agt 2028',
  },
  {
    id: 3,
    title: 'Kartu Mahasiswa',
    category: 'Pendidikan',
    referenceNumber: '2024010045',
    expiryDate: 'Aktif',
  },
];

export default function AssetsScreen() {
  const [activeTab, setActiveTab] = useState<AssetTab>('GARAGE');
  const [assets, setAssets] = useState<AssetItem[]>(INITIAL_ASSETS);
  const [docs, setDocs] = useState<DocumentItem[]>(INITIAL_DOCS);

  // State Modal Aset
  const [assetModalVisible, setAssetModalVisible] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetType, setAssetType] = useState<AssetType>('VEHICLE');
  const [assetOdometer, setAssetOdometer] = useState('');
  const [assetNextService, setAssetNextService] = useState('');

  // State Modal Dokumen
  const [docModalVisible, setDocModalVisible] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState('');
  const [docRef, setDocRef] = useState('');
  const [docExpiry, setDocExpiry] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const savedAssets = await AsyncStorage.getItem(ASSETS_STORAGE_KEY);
        const savedDocs = await AsyncStorage.getItem(DOCS_STORAGE_KEY);
        if (savedAssets) setAssets(JSON.parse(savedAssets));
        if (savedDocs) setDocs(JSON.parse(savedDocs));
      } catch (e) {
        console.log('Gagal memuat data aset/dokumen:', e);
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

  const handleAddAsset = () => {
    if (!assetName.trim() || !assetNextService.trim()) {
      Alert.alert('Input kurang', 'Isi nama aset dan jadwal servis berikutnya.');
      return;
    }
    const newItem: AssetItem = {
      id: Date.now(),
      name: assetName.trim(),
      type: assetType,
      odometer: assetType === 'VEHICLE' ? assetOdometer.trim() || '-' : undefined,
      nextService: assetNextService.trim(),
    };
    saveAssets([newItem, ...assets]);
    setAssetName('');
    setAssetOdometer('');
    setAssetNextService('');
    setAssetModalVisible(false);
  };

  const handleAddDoc = () => {
    if (!docTitle.trim()) {
      Alert.alert('Input kurang', 'Isi judul dokumen terlebih dahulu.');
      return;
    }
    const newDoc: DocumentItem = {
      id: Date.now(),
      title: docTitle.trim(),
      category: docCategory.trim() || 'Umum',
      referenceNumber: docRef.trim() || '-',
      expiryDate: docExpiry.trim() || 'Tidak ada',
    };
    saveDocs([newDoc, ...docs]);
    setDocTitle('');
    setDocCategory('');
    setDocRef('');
    setDocExpiry('');
    setDocModalVisible(false);
  };

  const getAssetIcon = (type: AssetType) => {
    if (type === 'VEHICLE') return 'bicycle-outline';
    if (type === 'ELECTRONIC') return 'laptop-outline';
    return 'cube-outline';
  };

  return (
    <View style={styles.container}>
      {/* Segmented Tab */}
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
              <View key={item.id} style={styles.card}>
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
              <View key={doc.id} style={styles.card}>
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
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Modal Tambah Aset */}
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
                  placeholder="Contoh: 12.500 km"
                  value={assetOdometer}
                  onChangeText={setAssetOdometer}
                />
              </>
            )}

            <Text style={styles.inputLabel}>Jadwal Servis Berikutnya</Text>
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

      {/* Modal Tambah Dokumen */}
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