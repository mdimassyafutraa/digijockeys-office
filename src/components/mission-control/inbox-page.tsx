"use client";

import { useEffect, useState } from "react";
import { Mail, RefreshCw, Send, User } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { EmptyState } from "@/components/ui/empty-state";
import { ResponsiveTable, type Column } from "@/components/ui/responsive-table";
import styles from "./google-pages.module.css";
import tableStyles from "./mission-pages.module.css";

type Email = {
  id: string;
  from: string;
  subject: string;
  date: string;
};

export function InboxPage() {
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch("/api/google/inbox");
      const data = await res.json();
      setEmails(data.messages || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/google/inbox")
      .then((res) => res.json())
      .then((data) => {
        if (active) setEmails(data.messages || []);
      })
      .catch((e) => console.error(e))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const columns: Column<Email>[] = [
    {
      key: "from",
      header: "Pengirim",
      mobileTitle: true,
      render: (row) => (
        <div className={styles.senderWrap}>
          <User size={14} />
          <span className={styles.sender}>{row.from}</span>
        </div>
      ),
      mobileLabel: "Pengirim",
    },
    {
      key: "subject",
      header: "Subjek",
      render: (row) => <span className={styles.subject}>{row.subject}</span>,
      mobileLabel: "Subjek",
    },
    {
      key: "date",
      header: "Tanggal",
      render: (row) => (
        <span className={tableStyles.mono}>
          {new Date(row.date).toLocaleString("id-ID")}
        </span>
      ),
      mobileLabel: "Tanggal",
    },
    {
      key: "action",
      header: "Aksi",
      render: () => (
        <button className={styles.btnAction} title="Reply">
          <Send size={12} />
        </button>
      ),
      mobileLabel: "",
    },
  ];

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Inbox"
        description="Pesan terbaru dari digijockeysagent@gmail.com via Google Gmail API."
      />

      <div className={styles.toolbar}>
        <button className={styles.btnSecondary} onClick={refresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
        </button>
      </div>

      <Panel label="Unread Messages">
        {emails.length === 0 && !loading ? (
          <EmptyState
            icon={Mail}
            title="Inbox Kosong"
            description="Tidak ada pesan belum terbaca saat ini."
          />
        ) : (
          <ResponsiveTable
            columns={columns}
            data={emails}
            rowKey={(row) => row.id}
            pageSize={10}
            emptyMessage="Tidak ada pesan."
          />
        )}
      </Panel>
    </div>
  );
}
