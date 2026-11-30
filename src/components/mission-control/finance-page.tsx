"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Plus, Search, Trash2, Wallet } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ResponsiveTable, type Column } from "@/components/ui/responsive-table";
import { SectionHeading } from "@/components/ui/section-heading";
import {
  FINANCE_CATEGORIES,
  formatIdr,
  summarizeFinanceEntries,
  type FinanceEntry,
  type FinanceTxType,
} from "@/lib/finance/types";
import styles from "./finance-page.module.css";
import tableStyles from "./mission-pages.module.css";

const SOURCE_LABEL: Record<FinanceEntry["source"], string> = {
  telegram_bot: "Bot Telegram",
  dashboard: "Dashboard",
  google_sheets: "Google Sheets",
};

export function FinancePage({
  initialEntries,
  tableReady,
  loadError,
  sheetUrl,
}: {
  initialEntries: FinanceEntry[];
  tableReady: boolean;
  loadError: string | null;
  sheetUrl: string | null;
}) {
  const [entries, setEntries] = useState<FinanceEntry[]>(initialEntries);
  const [typeFilter, setTypeFilter] = useState<"all" | FinanceTxType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(loadError);

  // Form state
  const [txType, setTxType] = useState<FinanceTxType>("income");
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<string>(FINANCE_CATEGORIES[0]);
  const [amountIdr, setAmountIdr] = useState("");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");

  const summary = useMemo(() => summarizeFinanceEntries(entries), [entries]);

  const categories = useMemo(() => {
    const set = new Set<string>(FINANCE_CATEGORIES);
    for (const e of entries) set.add(e.category);
    return Array.from(set);
  }, [entries]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (typeFilter !== "all" && e.txType !== typeFilter) return false;
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (
        q &&
        !e.description.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q) &&
        !e.note.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, typeFilter, categoryFilter, query]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(amountIdr.replace(/[^0-9]/g, ""));
    if (!description.trim() || !numeric || numeric <= 0) {
      setError("Deskripsi dan nominal IDR (> 0) wajib diisi.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/finance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txType,
          txDate,
          category,
          amountIdr: numeric,
          description: description.trim(),
          note: note.trim(),
        }),
      });
      const json = (await res.json()) as { entry?: FinanceEntry; error?: string };
      if (!res.ok || !json.entry) {
        setError(json.error ?? "Gagal menyimpan transaksi.");
        return;
      }
      setEntries((prev) => [json.entry!, ...prev]);
      setDescription("");
      setAmountIdr("");
      setNote("");
      setShowForm(false);
    } catch {
      setError("Koneksi gagal saat menyimpan transaksi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/finance/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setError(json.error ?? "Gagal menghapus transaksi.");
        return;
      }
      setEntries((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Koneksi gagal saat menghapus transaksi.");
    } finally {
      setBusy(false);
    }
  }

  const columns: Column<FinanceEntry>[] = [
    {
      key: "txDate",
      header: "Tanggal",
      render: (row) => <span className={tableStyles.mono}>{row.txDate}</span>,
      mobileLabel: "Tanggal",
    },
    {
      key: "txType",
      header: "Tipe",
      render: (row) => (
        <span
          className={`${styles.badge} ${
            row.txType === "income" ? styles.badgeIncome : styles.badgeExpense
          }`}
        >
          {row.txType === "income" ? "Masuk" : "Keluar"}
        </span>
      ),
      mobileLabel: "Tipe",
    },
    {
      key: "category",
      header: "Kategori",
      render: (row) => row.category,
      hideOnMobile: true,
      mobileLabel: "Kategori",
    },
    {
      key: "description",
      header: "Deskripsi",
      mobileTitle: true,
      render: (row) => (
        <>
          {row.description}
          {row.note && <div className={tableStyles.fileMeta}>{row.note}</div>}
        </>
      ),
      mobileLabel: "Deskripsi",
    },
    {
      key: "amount",
      header: "Nominal",
      render: (row) => (
        <span
          className={`${tableStyles.mono} ${
            row.txType === "income" ? styles.incomeText : styles.expenseText
          }`}
        >
          {row.txType === "income" ? "+" : "-"}
          {formatIdr(row.amountIdr)}
        </span>
      ),
      mobileLabel: "Nominal",
    },
    {
      key: "source",
      header: "Sumber",
      render: (row) => SOURCE_LABEL[row.source],
      hideOnMobile: true,
      mobileLabel: "Sumber",
    },
    {
      key: "synced",
      header: "Sheets",
      render: (row) => (
        <span
          className={`${styles.badge} ${
            row.sheetSynced ? styles.badgeSynced : styles.badgePending
          }`}
        >
          {row.sheetSynced ? "Synced" : "Pending"}
        </span>
      ),
      mobileLabel: "Sheets",
    },
    {
      key: "action",
      header: "Aksi",
      render: (row) => (
        <button
          type="button"
          className={styles.btnDanger}
          disabled={busy}
          onClick={() => void handleDelete(row.id)}
          title="Hapus transaksi"
        >
          <Trash2 size={12} />
        </button>
      ),
      mobileLabel: "",
    },
  ];

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Finance"
        description="Keuangan gabungan Digijockeys (pemasukan & pengeluaran). Input lewat bot Telegram atau dashboard tersinkron ke Google Sheets."
      />

      {!tableReady && (
        <div className={styles.notice}>
          Tabel Supabase <code>finance_entries</code> belum siap. Jalankan migration terlebih dahulu.
        </div>
      )}

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Pemasukan</span>
          <span className={`${styles.kpiValue} ${styles.incomeText}`}>
            {formatIdr(summary.totalIncome)}
          </span>
          <span className={styles.kpiSub}>Bulan ini: {formatIdr(summary.monthIncome)}</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Total Pengeluaran</span>
          <span className={`${styles.kpiValue} ${styles.expenseText}`}>
            {formatIdr(summary.totalExpense)}
          </span>
          <span className={styles.kpiSub}>Bulan ini: {formatIdr(summary.monthExpense)}</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Saldo Bersih</span>
          <span
            className={`${styles.kpiValue} ${
              summary.netBalance >= 0 ? styles.incomeText : styles.expenseText
            }`}
          >
            {formatIdr(summary.netBalance)}
          </span>
          <span className={styles.kpiSub}>{entries.length} transaksi tercatat</span>
        </div>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Google Sheets Sync</span>
          <span className={styles.kpiValue}>
            {summary.syncedCount}/{entries.length}
          </span>
          <span className={styles.kpiSub}>
            {summary.pendingSyncCount > 0
              ? `${summary.pendingSyncCount} menunggu sync (tiap 5m)`
              : "Semua sinkron ke Sheets"}
          </span>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.filterRow}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => setShowForm((v) => !v)}
          >
            <Plus size={14} /> Catat Transaksi
          </button>
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noreferrer"
              className={styles.btnSecondary}
            >
              <ExternalLink size={14} /> Buka Google Sheet
            </a>
          )}
        </div>

        <div className={styles.filterRow}>
          <Search size={14} />
          <input
            className={styles.input}
            placeholder="Cari deskripsi / kategori…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {showForm && (
        <Panel label="Catat Transaksi Baru">
          <form onSubmit={handleCreate} className={styles.page}>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label>Tipe</label>
                <select
                  className={styles.select}
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as FinanceTxType)}
                >
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>
              </div>
              <div className={styles.field}>
                <label>Tanggal</label>
                <input
                  type="date"
                  className={styles.input}
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label>Kategori</label>
                <select
                  className={styles.select}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {FINANCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label>Nominal (IDR)</label>
                <input
                  type="number"
                  min={1}
                  className={styles.input}
                  placeholder="500000"
                  value={amountIdr}
                  onChange={(e) => setAmountIdr(e.target.value)}
                />
              </div>
            </div>
            <div className={styles.formGrid}>
              <div className={styles.field}>
                <label>Deskripsi</label>
                <input
                  className={styles.input}
                  placeholder="Contoh: DP Jasa Landing Page"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className={styles.field}>
                <label>Catatan (opsional)</label>
                <input
                  className={styles.input}
                  placeholder="Invoice / klien / metode bayar"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>
            <div className={styles.filterRow}>
              <button type="submit" className={styles.btnPrimary} disabled={busy}>
                {busy ? "Menyimpan…" : "Simpan Transaksi"}
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setShowForm(false)}
              >
                Batal
              </button>
            </div>
          </form>
        </Panel>
      )}

      <div className={styles.filterRow}>
        {(
          [
            { id: "all", label: "Semua" },
            { id: "income", label: "Pemasukan" },
            { id: "expense", label: "Pengeluaran" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            className={typeFilter === t.id ? styles.chipActive : styles.chip}
            onClick={() => setTypeFilter(t.id)}
          >
            {t.label}
          </button>
        ))}
        <span style={{ width: 12 }} />
        <button
          type="button"
          className={categoryFilter === "all" ? styles.chipActive : styles.chip}
          onClick={() => setCategoryFilter("all")}
        >
          Semua Kategori
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className={categoryFilter === c ? styles.chipActive : styles.chip}
            onClick={() => setCategoryFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {summary.byCategory.length > 0 && (
        <Panel label="Ringkasan per Kategori">
          <div className={styles.catGrid}>
            {summary.byCategory.map((c) => (
              <div key={c.category} className={styles.catCard}>
                <span className={styles.catName}>{c.category}</span>
                <div className={styles.catNums}>
                  <span className={styles.incomeText}>+{formatIdr(c.income)}</span>
                  <span className={styles.expenseText}>-{formatIdr(c.expense)}</span>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel label="Riwayat Transaksi">
        <PanelHeader>
          <span className={tableStyles.note}>
            Menampilkan {visible.length} dari {entries.length} transaksi. Input dari chat bot
            langsung masuk ke Google Sheets & daftar ini.
          </span>
        </PanelHeader>
        {visible.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Belum ada transaksi"
            description="Kirim transaksi lewat chat bot Telegram atau klik Catat Transaksi di atas."
          />
        ) : (
          <ResponsiveTable
            columns={columns}
            data={visible}
            rowKey={(row) => row.id}
            pageSize={10}
            emptyMessage="Tidak ada transaksi yang cocok."
          />
        )}
      </Panel>
    </div>
  );
}
