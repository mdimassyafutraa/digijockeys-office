"use client";

import { useMemo } from "react";
import { ChartNoAxesCombined } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { ResponsiveTable, type Column } from "@/components/ui/responsive-table";
import { SectionHeading } from "@/components/ui/section-heading";
import type {
  MissionSessions,
  MissionUsage,
} from "@/lib/monitoring/mission-control";
import styles from "./mission-pages.module.css";

type ModelRow = NonNullable<MissionUsage>["models"][number];
type SourceRow = NonNullable<MissionUsage>["bySource"][number];

function compact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

function money(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `$${value.toFixed(4)}`;
}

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

export function UsagePage({
  usage,
  sessions,
  collectedAt,
}: {
  usage: MissionUsage | null;
  sessions: MissionSessions | null;
  collectedAt: string | null;
}) {
  const models = useMemo(() => usage?.models ?? [], [usage]);
  const bySource = useMemo(() => usage?.bySource ?? [], [usage]);

  const maxTokens = useMemo(() => {
    const totals = models.map((model) => (model.inputTokens ?? 0) + (model.outputTokens ?? 0));
    return Math.max(1, ...totals);
  }, [models]);

  const modelColumns = useMemo((): Column<ModelRow>[] => [
    {
      key: "model",
      header: "Model",
      mobileTitle: true,
      render: (row) => <span className={styles.mono}>{row.model}</span>,
      mobileLabel: "Model",
    },
    {
      key: "provider",
      header: "Provider",
      render: (row) => row.provider || "—",
      hideOnMobile: true,
      mobileLabel: "Provider",
    },
    {
      key: "billing",
      header: "Billing",
      render: (row) => row.billingMode ?? "—",
      hideOnMobile: true,
      mobileLabel: "Billing",
    },
    {
      key: "calls",
      header: "Calls",
      className: styles.numeric,
      render: (row) => compact(row.calls),
      mobileLabel: "Calls",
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
    {
      key: "cacheR",
      header: "Cache R",
      className: styles.numeric,
      render: (row) => compact(row.cacheReadTokens),
      hideOnMobile: true,
      mobileLabel: "Cache R",
    },
    {
      key: "reasoning",
      header: "Reasoning",
      className: styles.numeric,
      render: (row) => compact(row.reasoningTokens),
      hideOnMobile: true,
      mobileLabel: "Reasoning",
    },
    {
      key: "cost",
      header: "Cost",
      className: styles.numeric,
      render: (row) =>
        usage?.costPriced &&
        (row.actualCostUsd !== null || row.estimatedCostUsd !== null)
          ? money(row.actualCostUsd ?? row.estimatedCostUsd)
          : "—",
      mobileLabel: "Cost",
    },
    {
      key: "lastSeen",
      header: "Last seen",
      render: (row) => <span title={absolute(row.lastSeen)}>{relative(row.lastSeen)}</span>,
      mobileLabel: "Last seen",
    },
  ], [usage?.costPriced]);

  const sourceColumns: Column<SourceRow>[] = [
    {
      key: "source",
      header: "Source",
      mobileTitle: true,
      render: (row) => row.source,
      mobileLabel: "Source",
    },
    {
      key: "sessions",
      header: "Sessions",
      className: styles.numeric,
      render: (row) => compact(row.sessions),
      mobileLabel: "Sessions",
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

  return (
    <div className={styles.page}>
      <SectionHeading
        title="Usage"
        description="Token and cost totals reported by the model router across every Hermes profile. Costs are only shown when the router actually prices the model — an unpriced model is not free."
      />

      {!usage ? (
        <EmptyState
          icon={ChartNoAxesCombined}
          title="Usage data is not available"
          description="The collector could not read the router's usage database. No totals are shown rather than reporting zero spend."
        />
      ) : (
        <>
          <div className={styles.summaryRow}>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Sessions</span>
              <strong className={styles.summaryValue}>{compact(usage.totals.sessions)}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>API calls</span>
              <strong className={styles.summaryValue}>{compact(usage.totals.apiCalls)}</strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Input tokens</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.inputTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Output tokens</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.outputTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Cache read</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.cacheReadTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Reasoning</span>
              <strong className={styles.summaryValue}>
                {compact(usage.totals.reasoningTokens)}
              </strong>
            </div>
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Cost</span>
              <strong className={styles.summaryValue}>
                {usage.costPriced
                  ? money(usage.totals.actualCostUsd ?? usage.totals.estimatedCostUsd)
                  : "not priced"}
              </strong>
            </div>
          </div>

          {!usage.costPriced && (
            <p className={styles.warning}>
              The router reports no pricing for any of these models, so spend is
              unknown rather than $0. Token counts above are still accurate.
            </p>
          )}

          <Panel label="Tokens by model">
            <PanelHeader>
              <span className={styles.note}>
                {models.length} model{models.length === 1 ? "" : "s"} · input + output
              </span>
            </PanelHeader>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {models.map((model) => {
                const total = (model.inputTokens ?? 0) + (model.outputTokens ?? 0);
                const width = Math.round((total / maxTokens) * 100);
                return (
                  <div className={styles.barRow} key={`${model.provider}-${model.model}`}>
                    <span className={styles.barLabel} title={model.model}>
                      {model.model}
                    </span>
                    <span className={styles.barTrack}>
                      <span className={styles.barFill} style={{ width: `${width}%` }} />
                    </span>
                    <span className={styles.barValue}>{compact(total)}</span>
                  </div>
                );
              })}
              {models.length === 0 && (
                <p className={styles.emptyBody}>No model usage recorded yet.</p>
              )}
            </div>
          </Panel>

          <Panel label="Model detail">
            <ResponsiveTable
              columns={modelColumns}
              data={models}
              rowKey={(row) => `${row.provider}-${row.model}`}
              pageSize={10}
              emptyMessage="No model usage recorded yet."
            />
          </Panel>

          {bySource.length > 0 && (
            <Panel label="By session source">
              <ResponsiveTable
                columns={sourceColumns}
                data={bySource}
                rowKey={(row) => row.source}
                pageSize={10}
                emptyMessage="No source data."
              />
            </Panel>
          )}

          <p className={styles.footNote} title={absolute(collectedAt)}>
            Usage collected {relative(collectedAt)}
            {sessions ? ` · ${sessions.sessions.length} sessions in the current window` : ""}.
          </p>
        </>
      )}
    </div>
  );
}
