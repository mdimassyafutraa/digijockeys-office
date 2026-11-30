"use client";

import { useMemo, useState } from "react";
import { Search, Wallet } from "lucide-react";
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
import fStyles from "@/components/mission-control/finance-page.module.css";
import tableStyles from "@/components/mission-control/mission-pages.module.css";

const SOURCE_LABEL: Record<FinanceEntry["source"], string> = {
  telegram_bot: "Bot Telegram",
  dashboard: "Dashboard",
  google_sheets: "Google Sheets",
};

export function FinanceHistoryPage({ initialEntries }: { initialEntries: FinanceEntry[] }) {
  const [typeFilter, setTypeFilter] = useState<"all" | FinanceTxType>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const summary = useMemo(() => summarizeFinanceEntries(initialEntries), [initialEntries]);
  const categories = useMemo(() => {
    const set = new Set<string>(FINANCE_CATEGORIES);
    for (const e of initialEntries) set.add(e.category);
    return Array.from(set);
  }, [initialEntries]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialEntries.filter((e) => {
      if (typeFilter !== "all" && e.txType !== typeFilter) return false;
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (q && !e.description.toLowerCase().includes(q) && !e.category.toLowerCase().includes(q) && !e.note.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [initialEntries, typeFilter, categoryFilter, query]);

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
        <span className={`${fStyles.badge} ${row.txType === "income" ? fStyles.badgeIncome : fStyles.badgeExpense}`}>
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
        <span className={`${tableStyles.mono} ${row.txType === "income" ? fStyles.incomeText : fStyles.expenseText}`}>
          {row.txType === "income" ? "+" : "-"}{formatIdr(row.amountIdr)}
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
        <span className={`${fStyles.badge} ${row.sheetSynced ? fStyles.badgeSynced : fStyles.badgePending}`}>
          {row.sheetSynced ? "Synced" : "Pending"}
        </span>
      ),
      mobileLabel: "Sheets",
    },
  ];

  return (
    <div className={fStyles.page}>
      <SectionHeading title="Finance History" description="Riwayat lengkap seluruh transaksi keuangan DigiJockeys. Hanya tampilan — tanpa aksi." />

      <div className={fStyles.kpiGrid}>
        <div className={fStyles.kpiCard}><span className={fStyles.kpiLabel}>Total Pemasukan</span><span className={`${fStyles.kpiValue} ${fStyles.incomeText}`}>{formatIdr(summary.totalIncome)}</span><span className={fStyles.kpiSub}>{summary.monthIncome ? `Bulan ini: ${formatIdr(summary.monthIncome)}` : "—"}</span></div>
        <div className={fStyles.kpiCard}><span className={fStyles.kpiLabel}>Total Pengeluaran</span><span className={`${fStyles.kpiValue} ${fStyles.expenseText}`}>{formatIdr(summary.totalExpense)}</span><span className={fStyles.kpiSub}>{summary.monthExpense ? `Bulan ini: ${formatIdr(summary.monthExpense)}` : "—"}</span></div>
        <div className={fStyles.kpiCard}><span className={fStyles.kpiLabel}>Saldo Bersih</span><span className={`${fStyles.kpiValue} ${summary.netBalance >= 0 ? fStyles.incomeText : fStyles.expenseText}`}>{formatIdr(summary.netBalance)}</span><span className={fStyles.kpiSub}>{initialEntries.length} transaksi</span></div>
      </div>

      <div className={fStyles.toolbar}>
        <div className={fStyles.filterRow}>
          <Search size={14} />
          <input className={fStyles.input} placeholder="Cari deskripsi / kategori…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div className={fStyles.filterRow}>
        {([{ id: "all", label: "Semua" }, { id: "income", label: "Pemasukan" }, { id: "expense", label: "Pengeluaran" }] as const).map((t) => (
          <button key={t.id} type="button" className={typeFilter === t.id ? fStyles.chipActive : fStyles.chip} onClick={() => setTypeFilter(t.id)}>{t.label}</button>
        ))}
        <span style={{ width: 12 }} />
        <button type="button" className={categoryFilter === "all" ? fStyles.chipActive : fStyles.chip} onClick={() => setCategoryFilter("all")}>Semua Kategori</button>
        {categories.map((c) => (
          <button key={c} type="button" className={categoryFilter === c ? fStyles.chipActive : fStyles.chip} onClick={() => setCategoryFilter(c)}>{c}</button>
        ))}
      </div>

      <Panel label="Riwayat Transaksi">
        <PanelHeader><span className={tableStyles.note}>Menampilkan {visible.length} dari {initialEntries.length} transaksi.</span></PanelHeader>
        {visible.length === 0 ? (
          <EmptyState icon={Wallet} title="Belum ada transaksi" description="Kirim transaksi lewat chat bot Telegram." />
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
