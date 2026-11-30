"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./responsive-table.module.css";

/* ------------------------------------------------------------------ */
/*  Column definition                                                   */
/* ------------------------------------------------------------------ */

export type Column<T> = {
  /** Header label */
  header: string;
  /** Unique key (used as React key) */
  key: string;
  /** Render cell content */
  render: (row: T, index: number) => React.ReactNode;
  /** Extra className for <th> and <td> */
  className?: string;
  /** If true, column is hidden on mobile card view (< 768px) */
  hideOnMobile?: boolean;
  /** If true, this column is shown as the card "title" on mobile */
  mobileTitle?: boolean;
  /** Priority label shown on mobile cards (e.g. "Tanggal") */
  mobileLabel?: string;
};

/* ------------------------------------------------------------------ */
/*  Props                                                               */
/* ------------------------------------------------------------------ */

type Props<T> = {
  columns: Column<T>[];
  data: T[];
  /** Unique key extractor */
  rowKey: (row: T, index: number) => string;
  /** Rows per page (default 10) */
  pageSize?: number;
  /** Show empty state */
  emptyMessage?: string;
  /** Additional className on wrapper */
  className?: string;
};

/* ------------------------------------------------------------------ */
/*  Component                                                           */
/* ------------------------------------------------------------------ */

export function ResponsiveTable<T>({
  columns,
  data,
  rowKey,
  pageSize = 10,
  emptyMessage = "Tidak ada data.",
  className,
}: Props<T>) {
  const [page, setPage] = useState(0);

  // Reset page when data length changes dramatically
  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));

  // Clamp page
  const safePage = Math.min(page, totalPages - 1);
  if (safePage !== page) {
    // Will update on next render
    setTimeout(() => setPage(safePage), 0);
  }

  const pageData = useMemo(
    () => data.slice(safePage * pageSize, (safePage + 1) * pageSize),
    [data, safePage, pageSize],
  );

  const start = safePage * pageSize + 1;
  const end = Math.min((safePage + 1) * pageSize, data.length);

  if (data.length === 0) {
    return <p className={styles.empty}>{emptyMessage}</p>;
  }

  return (
    <div className={`${styles.wrapper} ${className ?? ""}`}>
      {/* Desktop table */}
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${col.className ?? ""} ${col.hideOnMobile ? styles.hideMobile : ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageData.map((row, i) => (
              <tr key={rowKey(row, safePage * pageSize + i)}>
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`${col.className ?? ""} ${col.hideOnMobile ? styles.hideMobile : ""}`}
                  >
                    {col.render(row, safePage * pageSize + i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className={styles.cardList}>
        {pageData.map((row, i) => {
          const globalIdx = safePage * pageSize + i;
          const titleCol = columns.find((c) => c.mobileTitle);
          return (
            <div key={rowKey(row, globalIdx)} className={styles.card}>
              {titleCol && (
                <div className={styles.cardTitle}>
                  {titleCol.render(row, globalIdx)}
                </div>
              )}
              {columns
                .filter((c) => !c.mobileTitle)
                .map((col) => (
                  <div key={col.key} className={styles.cardRow}>
                    <span className={styles.cardLabel}>
                      {col.mobileLabel ?? col.header}
                    </span>
                    <span className={styles.cardValue}>
                      {col.render(row, globalIdx)}
                    </span>
                  </div>
                ))}
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          <span className={styles.pageInfo}>
            {start}–{end} dari {data.length}
          </span>
          <div className={styles.pageButtons}>
            <button
              type="button"
              className={styles.pageBtn}
              disabled={safePage === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>
            {/* Page numbers — show max 5 */}
            {Array.from({ length: totalPages }, (_, idx) => idx)
              .filter((idx) => {
                if (totalPages <= 5) return true;
                if (idx === 0 || idx === totalPages - 1) return true;
                return Math.abs(idx - safePage) <= 1;
              })
              .reduce<(number | "…")[]>((acc, idx, i, arr) => {
                if (i > 0 && idx - (arr[i - 1] as number) > 1) acc.push("…");
                acc.push(idx);
                return acc;
              }, [])
              .map((item, idx) =>
                item === "…" ? (
                  <span key={`dots-${idx}`} className={styles.pageDots}>
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className={`${styles.pageBtn} ${item === safePage ? styles.pageBtnActive : ""}`}
                    onClick={() => setPage(item)}
                  >
                    {item + 1}
                  </button>
                ),
              )}
            <button
              type="button"
              className={styles.pageBtn}
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              aria-label="Halaman berikutnya"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
