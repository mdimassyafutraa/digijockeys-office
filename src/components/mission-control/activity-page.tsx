"use client";

import { useMemo, useState } from "react";
import { Activity, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/ui/panel";
import { ResponsiveTable, type Column } from "@/components/ui/responsive-table";
import { SectionHeading } from "@/components/ui/section-heading";
import type { MissionSessions } from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

type SessionRow = MissionSessions["sessions"][number];
type MessageRow = MissionSessions["recentMessages"][number];

function relative(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  if (!Number.isFinite(then)) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86_400) return `${Math.round(seconds / 3600)}h ago`;
  return `${Math.round(seconds / 86_400)}d ago`;
}

function absolute(iso: string | null): string {
  if (!iso) return "—";
  const then = Date.parse(iso);
  return Number.isFinite(then) ? new Date(then).toLocaleString() : "—";
}

function compact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function ActivityPage({
  sessions,
  collectedAt,
}: {
  sessions: MissionSessions | null;
  collectedAt: string | null;
}) {
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = sessions?.sessions ?? [];
    if (!needle) return list;
    return list.filter(
      (session) =>
        (session.title ?? "").toLowerCase().includes(needle) ||
        (session.model ?? "").toLowerCase().includes(needle) ||
        (session.source ?? "").toLowerCase().includes(needle) ||
        (session.profileName ?? "").toLowerCase().includes(needle) ||
        (session.id ?? "").toLowerCase().includes(needle),
    );
  }, [sessions, query]);

  const sessionColumns: Column<SessionRow>[] = [
    {
      key: "startedAt",
      header: "Started",
      render: (row) => <span title={absolute(row.startedAt)}>{relative(row.startedAt)}</span>,
      mobileLabel: "Started",
    },
    {
      key: "title",
      header: "Title",
      mobileTitle: true,
      render: (row) => (
        <>
          {row.title ?? "(untitled)"}
          <div className={styles.mono}>{row.id ?? "—"}</div>
        </>
      ),
      mobileLabel: "Title",
    },
    {
      key: "agent",
      header: "Agent",
      render: (row) => <span className={styles.mono}>{row.profileName ?? "—"}</span>,
      mobileLabel: "Agent",
    },
    {
      key: "source",
      header: "Source",
      render: (row) => row.source ?? "—",
      hideOnMobile: true,
      mobileLabel: "Source",
    },
    {
      key: "model",
      header: "Model",
      render: (row) => <span className={styles.mono}>{row.model ?? "—"}</span>,
      hideOnMobile: true,
      mobileLabel: "Model",
    },
    {
      key: "state",
      header: "State",
      render: (row) => (row.open === null ? "unknown" : row.open ? "open" : "closed"),
      mobileLabel: "State",
    },
    {
      key: "msgs",
      header: "Msgs",
      className: styles.numeric,
      render: (row) => String(row.messageCount ?? "—"),
      hideOnMobile: true,
      mobileLabel: "Msgs",
    },
    {
      key: "tools",
      header: "Tools",
      className: styles.numeric,
      render: (row) => String(row.toolCallCount ?? "—"),
      hideOnMobile: true,
      mobileLabel: "Tools",
    },
    {
      key: "in",
      header: "In",
      className: styles.numeric,
      render: (row) => compact(row.inputTokens),
      mobileLabel: "In",
    },
    {
      key: "out",
      header: "Out",
      className: styles.numeric,
      render: (row) => compact(row.outputTokens),
      mobileLabel: "Out",
    },
  ];

  const recentMessages = useMemo(
    () => (sessions?.recentMessages ?? []).filter((m) => (m.size ?? 0) > 0).slice(0, 50),
    [sessions],
  );

  const messageColumns: Column<MessageRow>[] = [
    {
      key: "when",
      header: "When",
      render: (row) => <span title={absolute(row.at)}>{relative(row.at)}</span>,
      mobileLabel: "When",
    },
    {
      key: "role",
      header: "Role",
      render: (row) => <span className={styles.mono}>{row.role ?? "—"}</span>,
      mobileLabel: "Role",
    },
    {
      key: "tool",
      header: "Tool",
      render: (row) => row.toolName ?? "—",
      mobileLabel: "Tool",
    },
    {
      key: "session",
      header: "Session",
      render: (row) => <span className={styles.mono}>{row.sessionId ?? "—"}</span>,
      hideOnMobile: true,
      mobileLabel: "Session",
    },
    {
      key: "size",
      header: "Size",
      className: styles.numeric,
      render: (row) => String(row.size ?? "—"),
      mobileLabel: "Size",
    },
  ];

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Activity"
        description="Recent sessions from the Hermes runtime, across every profile. Each row is attributed to the profile whose database recorded it."
      />

      {!sessions ? (
        <EmptyState
          icon={Activity}
          title="Session data is not available"
          description="The collector could not read the runtime database. No activity is claimed rather than showing an empty history."
        />
      ) : (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Sessions</span>
              <strong className={styles.summaryValue}>
                {sessions.sessions.length}
                {sessions.truncated ? "+" : ""}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Still open</span>
              <strong className={styles.summaryValue}>{sessions.openSessions}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Recent messages</span>
              <strong className={styles.summaryValue}>
                {sessions.recentMessages.length}
              </strong>
            </div>
          </div>

          <div className={styles.filterRow}>
            <label className={styles.searchBox}>
              <Search aria-hidden="true" size={14} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, model, source or id"
                aria-label="Search sessions"
              />
            </label>
          </div>

          <Panel label="Sessions">
            <ResponsiveTable
              columns={sessionColumns}
              data={rows}
              rowKey={(row, i) => row.id ?? `${row.startedAt}-${i}`}
              pageSize={15}
              emptyMessage={`No session matches "${query}".`}
            />
          </Panel>

          {recentMessages.length > 0 && (
            <Panel label="Recent messages">
              <ResponsiveTable
                columns={messageColumns}
                data={recentMessages}
                rowKey={(row, i) => `${row.sessionId}-${row.at}-${i}`}
                pageSize={15}
                emptyMessage="No recent messages."
              />
            </Panel>
          )}

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Session list collected {relative(collectedAt)}.
          </p>
        </>
      )}
    </div>
  );
}
