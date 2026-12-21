import React, { useState, useEffect, useMemo } from 'react';
import {
  Home,
  Calendar,
  Wallet,
  Car,
  BarChart3,
  Settings,
} from 'lucide-react';
import { apiRequest } from './services/api';
import {
  STORAGE_KEYS,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  CATEGORY_COLORS,
  SEED_ASSETS,
} from './utils/constants';
import {
  toDateStr,
  getTxTitle,
  generateDateStrip,
} from './utils/format';

import Sidebar from './components/Sidebar';
import MobileNav from './components/MobileNav';
import LockScreen from './components/LockScreen';
import Toast from './components/Toast';

import ScheduleModal from './components/modals/ScheduleModal';
import TransactionModal from './components/modals/TransactionModal';
import BudgetModal from './components/modals/BudgetModal';
import AssetModal from './components/modals/AssetModal';

import HomeView from './pages/HomeView';
import ScheduleView from './pages/ScheduleView';
import FinanceView from './pages/FinanceView';
import AssetsView from './pages/AssetsView';
import ReviewView from './pages/ReviewView';
import SettingsView from './pages/SettingsView';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');

  // Persisted UI Preferences
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.DARK_MODE) === 'true';
    } catch {
      return false;
    }
  });

  const [appLockEnabled, setAppLockEnabled] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.APP_LOCK) === 'true';
    } catch {
      return false;
    }
  });
  const [isLocked, setIsLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');

  // Dynamic Backend Data (MySQL via Express API)
  const [timeBlocks, setTimeBlocks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Local Preferences (Budgets & Assets)
  const [budgets, setBudgets] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BUDGETS);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [assets, setAssets] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ASSETS);
      return saved ? JSON.parse(saved) : SEED_ASSETS;
    } catch {
      return SEED_ASSETS;
    }
  });

  // Sync local preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DARK_MODE, String(isDark));
    } catch {}
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.APP_LOCK, String(appLockEnabled));
    } catch {}
  }, [appLockEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
    } catch {}
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ASSETS, JSON.stringify(assets));
    } catch {}
  }, [assets]);

  // Toast feedback
  const [toast, setToast] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  // Load real data from backend
  const loadFromBackend = async () => {
    try {
      setLoading(true);
      const [blockList, txList] = await Promise.all([
        apiRequest('/time-blocks'),
        apiRequest('/transactions'),
      ]);
      const normalizedBlocks = (blockList || []).map((b) => ({
        ...b,
        date: b.date ? String(b.date).slice(0, 10) : toDateStr(new Date()),
        start_time: b.start_time ? String(b.start_time).slice(0, 5) : '09:00',
        end_time: b.end_time ? String(b.end_time).slice(0, 5) : '10:00',
        is_completed: Boolean(b.is_completed),
      }));
      setTimeBlocks(normalizedBlocks);
      setTransactions(txList || []);
    } catch (err) {
      console.error('Gagal mengambil data dari backend:', err);
      showToast('Gagal terhubung ke server backend (port 5001)');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFromBackend();
  }, []);

  // ==========================================
  // SCHEDULE STATE & HANDLERS
  // ==========================================
  const dateStrip = useMemo(() => generateDateStrip(), []);
  const [selectedDate, setSelectedDate] = useState(() => toDateStr(new Date()));
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [blockForm, setBlockForm] = useState({
    title: '',
    category: 'Kerja',
    start_time: '09:00',
    end_time: '10:00',
  });

  const filteredBlocks = useMemo(() => {
    return timeBlocks
      .filter((b) => b.date === selectedDate)
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
  }, [timeBlocks, selectedDate]);

  const openAddBlock = () => {
    setEditingBlockId(null);
    setBlockForm({ title: '', category: 'Kerja', start_time: '09:00', end_time: '10:00' });
    setScheduleModalOpen(true);
  };

  const openEditBlock = (item) => {
    setEditingBlockId(item.id);
    setBlockForm({
      title: item.title,
      category: item.category || 'Lainnya',
      start_time: item.start_time || '09:00',
      end_time: item.end_time || '10:00',
    });
    setScheduleModalOpen(true);
  };

  const handleSaveBlock = async (e) => {
    e.preventDefault();
    if (!blockForm.title.trim()) return;
    const payload = {
      title: blockForm.title.trim(),
      category: blockForm.category,
      date: selectedDate,
      start_time: blockForm.start_time,
      end_time: blockForm.end_time,
      is_completed: false,
    };
    try {
      if (editingBlockId) {
        await apiRequest(`/time-blocks/${editingBlockId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Jadwal berhasil diperbarui');
      } else {
        await apiRequest('/time-blocks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Jadwal baru ditambahkan');
      }
      setScheduleModalOpen(false);
      await loadFromBackend();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan jadwal ke database');
    }
  };

  const toggleBlockComplete = async (id) => {
    const item = timeBlocks.find((b) => b.id === id);
    if (!item) return;
    try {
      await apiRequest(`/time-blocks/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...item, is_completed: !item.is_completed }),
      });
      await loadFromBackend();
    } catch (err) {
      console.error(err);
      showToast('Gagal memperbarui status jadwal');
    }
  };

  const deleteBlock = async (id) => {
    try {
      await apiRequest(`/time-blocks/${id}`, { method: 'DELETE' });
      showToast('Jadwal dihapus');
      await loadFromBackend();
    } catch (err) {
      console.error(err);
      showToast('Gagal menghapus jadwal');
    }
  };

  // ==========================================
  // FINANCE STATE & HANDLERS
  // ==========================================
  const [txSearch, setTxSearch] = useState('');
  const [txFilter, setTxFilter] = useState('Semua');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTxId, setEditingTxId] = useState(null);
  const [txForm, setTxForm] = useState({
    title: '',
    amountInput: '',
    type: 'EXPENSE',
    category: 'Makan',
  });

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetDrafts, setBudgetDrafts] = useState({});

  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'INCOME')
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [transactions]
  );
  const totalExpense = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'EXPENSE')
        .reduce((s, t) => s + Number(t.amount || 0), 0),
    [transactions]
  );
  const balance = totalIncome - totalExpense;
  const totalFlow = totalIncome + totalExpense;
  const incomeRatio = totalFlow > 0 ? Math.round((totalIncome / totalFlow) * 100) : 50;

  const expenseBreakdown = useMemo(() => {
    const grouped = {};
    transactions
      .filter((t) => t.type === 'EXPENSE')
      .forEach((t) => {
        const cat = t.category || 'Lainnya';
        grouped[cat] = (grouped[cat] || 0) + Number(t.amount || 0);
      });

    return Object.entries(grouped)
      .map(([cat, amount]) => {
        const limit = budgets[cat] || 0;
        const sharePercent = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0;
        const budgetPercent = limit > 0 ? Math.round((amount / limit) * 100) : 0;

        let color = CATEGORY_COLORS[cat] || '#64748B';
        if (limit > 0) {
          if (budgetPercent >= 100) color = '#EF4444';
          else if (budgetPercent >= 80) color = '#F59E0B';
          else color = '#10B981';
        }

        return {
          category: cat,
          amount,
          limit,
          sharePercent,
          budgetPercent,
          fillPercent: limit > 0 ? Math.min(budgetPercent, 100) : sharePercent,
          color,
          isOver: limit > 0 && budgetPercent >= 100,
          isNear: limit > 0 && budgetPercent >= 80 && budgetPercent < 100,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, totalExpense, budgets]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchCat = txFilter === 'Semua' || (t.category || 'Lainnya') === txFilter;
      const matchQ =
        !q ||
        getTxTitle(t).toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [transactions, txFilter, txSearch]);

  const openAddTx = () => {
    setEditingTxId(null);
    setTxForm({ title: '', amountInput: '', type: 'EXPENSE', category: EXPENSE_CATEGORIES[0] });
    setTxModalOpen(true);
  };

  const openEditTx = (item) => {
    const existingTitle = getTxTitle(item);
    setEditingTxId(item.id);
    setTxForm({
      title: existingTitle === 'Tanpa Judul' ? '' : existingTitle,
      amountInput: Number(item.amount || 0).toLocaleString('id-ID'),
      type: item.type,
      category:
        item.category ||
        (item.type === 'INCOME' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]),
    });
    setTxModalOpen(true);
  };

  const handleTxTypeChange = (nextType) => {
    const list = nextType === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setTxForm((prev) => ({
      ...prev,
      type: nextType,
      category: list.includes(prev.category) ? prev.category : list[0],
    }));
  };

  const handleSaveTx = async (e) => {
    e.preventDefault();
    const cleanAmount = Number(txForm.amountInput.replace(/\D/g, ''));
    if (!txForm.title.trim() || !cleanAmount) return;

    const text = txForm.title.trim();
    const payload = {
      title: text,
      description: text,
      note: text,
      notes: text,
      judul: text,
      keterangan: text,
      amount: cleanAmount,
      type: txForm.type,
      category: txForm.category,
    };

    try {
      if (editingTxId) {
        await apiRequest(`/transactions/${editingTxId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Transaksi diperbarui');
      } else {
        await apiRequest('/transactions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Transaksi dicatat');
      }
      setTxModalOpen(false);
      await loadFromBackend();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan transaksi ke database');
    }
  };

  const deleteTx = async (id) => {
    try {
      await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
      showToast('Transaksi dihapus');
      await loadFromBackend();
    } catch (err) {
      console.error(err);
      showToast('Gagal menghapus transaksi');
    }
  };

  const openBudgetModal = () => {
    const drafts = {};
    EXPENSE_CATEGORIES.forEach((cat) => {
      drafts[cat] = budgets[cat] ? Number(budgets[cat]).toLocaleString('id-ID') : '';
    });
    setBudgetDrafts(drafts);
    setBudgetModalOpen(true);
  };

  const handleSaveBudgets = (e) => {
    e.preventDefault();
    const parsed = {};
    EXPENSE_CATEGORIES.forEach((cat) => {
      const clean = Number((budgetDrafts[cat] || '').replace(/\D/g, ''));
      if (clean > 0) parsed[cat] = clean;
    });
    setBudgets(parsed);
    setBudgetModalOpen(false);
    showToast('Batas anggaran disimpan');
  };

  const handleExportCSV = () => {
    if (transactions.length === 0) {
      showToast('Belum ada transaksi untuk diekspor');
      return;
    }
    const header = 'ID,Judul,Tipe,Kategori,Nominal,Tanggal\n';
    const rows = transactions
      .map((t) => {
        const safeTitle = String(getTxTitle(t)).replace(/"/g, '""');
        return `${t.id},"${safeTitle}",${t.type},${t.category || 'Lainnya'},${t.amount || 0},${t.date || ''}`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DailyOS_Keuangan_${toDateStr(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File CSV berhasil diunduh');
  };

  // ==========================================
  // ASSETS STATE & HANDLERS
  // ==========================================
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [assetForm, setAssetForm] = useState({ name: '', kind: 'Kendaraan', status: '', notes: '' });

  const handleSaveAsset = (e) => {
    e.preventDefault();
    if (!assetForm.name.trim()) return;
    setAssets((prev) => [
      {
        id: Date.now(),
        name: assetForm.name.trim(),
        kind: assetForm.kind,
        status: assetForm.status.trim() || 'Aktif',
        notes: assetForm.notes.trim(),
      },
      ...prev,
    ]);
    setAssetForm({ name: '', kind: 'Kendaraan', status: '', notes: '' });
    setAssetModalOpen(false);
    showToast('Aset/Dokumen ditambahkan');
  };

  const deleteAsset = (id) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    showToast('Item dihapus dari Garasi & Dokumen');
  };

  // ==========================================
  // DASHBOARD COMPUTED METRICS
  // ==========================================
  const todayStr = toDateStr(new Date());
  const todayBlocks = timeBlocks.filter((b) => b.date === todayStr);
  const todayCompleted = todayBlocks.filter((b) => b.is_completed).length;
  const todayProgress =
    todayBlocks.length > 0 ? Math.round((todayCompleted / todayBlocks.length) * 100) : 0;
  const upcomingToday = todayBlocks
    .filter((b) => !b.is_completed)
    .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''))
    .slice(0, 4);

  const totalTasks = timeBlocks.length;
  const completedTasks = timeBlocks.filter((b) => b.is_completed).length;
  const overallCompletionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const weeklyBarData = useMemo(() => {
    return dateStrip.map((d) => {
      const dayBlocks = timeBlocks.filter((b) => b.date === d.dateStr);
      const done = dayBlocks.filter((b) => b.is_completed).length;
      const pct = dayBlocks.length > 0 ? Math.round((done / dayBlocks.length) * 100) : 0;
      return { ...d, total: dayBlocks.length, done, pct };
    });
  }, [dateStrip, timeBlocks]);

  // Theme helper classes
  const bgPage = isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const bgCard = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';
  const bgInput = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400';

  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'finance', label: 'Finance', icon: Wallet },
    { id: 'assets', label: 'Assets', icon: Car },
    { id: 'review', label: 'Review', icon: BarChart3 },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  const handleUnlock = () => {
    if (pinInput === '1234' || pinInput.length === 4) {
      setIsLocked(false);
      setPinInput('');
      showToast('DailyOS berhasil dibuka');
    } else {
      showToast('Masukkan 4 digit PIN');
    }
  };

  if (isLocked) {
    return (
      <LockScreen
        pinInput={pinInput}
        setPinInput={setPinInput}
        onUnlock={handleUnlock}
      />
    );
  }

  return (
    <div className={`min-h-screen flex flex-col md:flex-row transition-colors duration-200 ${bgPage}`}>
      <Sidebar
        navItems={navItems}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDark={isDark}
        setIsDark={setIsDark}
        bgCard={bgCard}
        textMuted={textMuted}
      />

      <main className="flex-1 pb-24 md:pb-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-4 sm:p-6 md:p-8 space-y-6">
          {loading && (
            <div className={`text-xs font-medium px-3 py-2 rounded-xl border inline-flex items-center gap-2 ${bgCard}`}>
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              Menyinkronkan data dari server MySQL...
            </div>
          )}

          {activeTab === 'home' && (
            <HomeView
              setActiveTab={setActiveTab}
              isDark={isDark}
              bgCard={bgCard}
              textMuted={textMuted}
              todayProgress={todayProgress}
              todayCompleted={todayCompleted}
              todayBlocksCount={todayBlocks.length}
              balance={balance}
              totalExpense={totalExpense}
              upcomingToday={upcomingToday}
              toggleBlockComplete={toggleBlockComplete}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleView
              filteredBlocks={filteredBlocks}
              dateStrip={dateStrip}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              openAddBlock={openAddBlock}
              openEditBlock={openEditBlock}
              toggleBlockComplete={toggleBlockComplete}
              deleteBlock={deleteBlock}
              bgCard={bgCard}
              textMuted={textMuted}
            />
          )}

          {activeTab === 'finance' && (
            <FinanceView
              isDark={isDark}
              bgCard={bgCard}
              textMuted={textMuted}
              balance={balance}
              incomeRatio={incomeRatio}
              totalIncome={totalIncome}
              totalExpense={totalExpense}
              expenseBreakdown={expenseBreakdown}
              txSearch={txSearch}
              setTxSearch={setTxSearch}
              txFilter={txFilter}
              setTxFilter={setTxFilter}
              filteredTransactions={filteredTransactions}
              handleExportCSV={handleExportCSV}
              openAddTx={openAddTx}
              openBudgetModal={openBudgetModal}
              openEditTx={openEditTx}
              deleteTx={deleteTx}
            />
          )}

          {activeTab === 'assets' && (
            <AssetsView
              assets={assets}
              onOpenAddModal={() => setAssetModalOpen(true)}
              deleteAsset={deleteAsset}
              isDark={isDark}
              bgCard={bgCard}
              textMuted={textMuted}
            />
          )}

          {activeTab === 'review' && (
            <ReviewView
              overallCompletionRate={overallCompletionRate}
              completedTasks={completedTasks}
              totalTasks={totalTasks}
              totalIncome={totalIncome}
              assetsCount={assets.length}
              weeklyBarData={weeklyBarData}
              isDark={isDark}
              bgCard={bgCard}
              textMuted={textMuted}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              isDark={isDark}
              setIsDark={setIsDark}
              appLockEnabled={appLockEnabled}
              setAppLockEnabled={setAppLockEnabled}
              setIsLocked={setIsLocked}
              showToast={showToast}
              bgCard={bgCard}
              textMuted={textMuted}
            />
          )}
        </div>
      </main>

      <MobileNav
        navItems={navItems}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isDark={isDark}
        textMuted={textMuted}
      />

      <ScheduleModal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        onSubmit={handleSaveBlock}
        editingBlockId={editingBlockId}
        blockForm={blockForm}
        setBlockForm={setBlockForm}
        bgCard={bgCard}
        bgInput={bgInput}
        textMuted={textMuted}
      />

      <TransactionModal
        isOpen={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        onSubmit={handleSaveTx}
        editingTxId={editingTxId}
        txForm={txForm}
        setTxForm={setTxForm}
        onTypeChange={handleTxTypeChange}
        bgCard={bgCard}
        bgInput={bgInput}
        textMuted={textMuted}
      />

      <BudgetModal
        isOpen={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        onSubmit={handleSaveBudgets}
        budgetDrafts={budgetDrafts}
        setBudgetDrafts={setBudgetDrafts}
        bgCard={bgCard}
        bgInput={bgInput}
      />

      <AssetModal
        isOpen={assetModalOpen}
        onClose={() => setAssetModalOpen(false)}
        onSubmit={handleSaveAsset}
        assetForm={assetForm}
        setAssetForm={setAssetForm}
        bgCard={bgCard}
        bgInput={bgInput}
        textMuted={textMuted}
      />

      <Toast message={toast} />
    </div>
  );
}
