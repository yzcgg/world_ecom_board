import { useEffect, useMemo, useState } from "react";

import { MetricPanel } from "@/components/MetricPanel";
import { TopBar } from "@/components/TopBar";
import { formatDateLabel, formatValue, getUnitModeLabel } from "@/lib/format";
import { filterSeriesByRange, groupObservations, toSeriesPoints } from "@/lib/series";
import { useBoardStore } from "@/store/useBoardStore";

export default function Home() {
  const { data, range, focusIds, loading, error, setRange, setFocusIds, load } = useBoardStore();
  const [hoverState, setHoverState] = useState<{ ratio: number; date: string } | null>(null);
  const [hoverLocked, setHoverLocked] = useState(false);
  const [selectedRange, setSelectedRange] = useState<{ startDate: string; endDate: string } | null>(null);
  const [selectionDraft, setSelectionDraft] = useState<{ startDate: string; endDate: string } | null>(null);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => (data ? groupObservations(data) : {}), [data]);

  if (loading) {
    return <StateShell title="正在读取本地数据" detail="加载 `public/data/dashboard.json` 中的同步结果。" />;
  }

  if (error || !data) {
    return <StateShell title="数据暂不可用" detail={error ?? "尚未生成本地数据，请先运行 `go run ./cmd/syncdata`。"} error />;
  }

  const activeRange = selectionDraft ?? selectedRange;

  const hoverRows = hoverState
    ? data.indicators
        .map((indicator) => {
          const series = grouped[indicator.indicatorId] ?? [];
          const point = findClosestPoint(series, hoverState.date);
          if (!point) {
            return null;
          }
          return {
            indicator,
            point,
          };
        })
        .filter((item): item is { indicator: (typeof data.indicators)[number]; point: (typeof grouped)[string][number] } => item !== null)
    : [];

  const rangeRows = activeRange
    ? data.indicators
        .map((indicator) => {
          const series = grouped[indicator.indicatorId] ?? [];
          const startPoint = findClosestPoint(series, activeRange.startDate);
          const endPoint = findClosestPoint(series, activeRange.endDate);
          if (!startPoint || !endPoint) {
            return null;
          }
          return {
            indicator,
            startPoint,
            endPoint,
          };
        })
        .filter(
          (
            item,
          ): item is {
            indicator: (typeof data.indicators)[number];
            startPoint: (typeof grouped)[string][number];
            endPoint: (typeof grouped)[string][number];
          } => item !== null,
        )
    : [];

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar data={data} range={range} onRangeChange={setRange} />

      <main className="grid w-full items-start gap-5 px-4 py-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-5">
        <section className="grid content-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {data.indicators.map((indicator) => {
            const series = toSeriesPoints(filterSeriesByRange(grouped[indicator.indicatorId] ?? [], range));
            return (
              <MetricPanel
                key={indicator.indicatorId}
                indicator={indicator}
                series={series}
                active={focusIds.includes(indicator.indicatorId)}
                hoverState={hoverState}
                hoverLocked={hoverLocked}
                selectedRange={activeRange}
                onHoverStateChange={(state) => {
                  if (!hoverLocked) {
                    setHoverState(state);
                  }
                }}
                onHoverLockToggle={(state) => {
                  if (hoverLocked) {
                    setHoverLocked(false);
                    return;
                  }
                  if (state) {
                    setHoverState(state);
                    setHoverLocked(true);
                  }
                }}
                onSelectionPreviewChange={setSelectionDraft}
                onSelectionChange={(rangeState) => {
                  setSelectionDraft(null);
                  setSelectedRange(rangeState);
                }}
                onSelectionClear={() => {
                  setSelectionDraft(null);
                  setSelectedRange(null);
                }}
                onActivate={(indicatorId) => {
                  const next = focusIds.includes(indicatorId)
                    ? focusIds.filter((item) => item !== indicatorId)
                    : [...focusIds.slice(-3), indicatorId];
                  setFocusIds(next.length > 0 ? next : [indicatorId]);
                }}
              />
            );
          })}
        </section>

        <aside className="sticky top-24 h-fit self-start rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_10px_24px_rgba(15,23,42,0.03)]">
          {activeRange ? (
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">Selected Range</div>
              <div className="mt-2 grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.08em] text-slate-500">开始</div>
                  <div className="mt-1 text-sm font-medium text-slate-950">{formatDateLabel(activeRange.startDate)}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.08em] text-slate-500">结束</div>
                  <div className="mt-1 text-sm font-medium text-slate-950">{formatDateLabel(activeRange.endDate)}</div>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {rangeRows.map(({ indicator, startPoint, endPoint }) => (
                  <div key={indicator.indicatorId} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-slate-900">{indicator.name}</div>
                        <div className="mt-0.5 text-[11px] leading-5 text-slate-500">{indicator.subtitle}</div>
                      </div>
                      <div className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] text-slate-500">
                        {getUnitModeLabel(indicator)}
                      </div>
                    </div>
                    <div className="mt-3 grid gap-2">
                      <RangeValueRow label="开始" point={startPoint} unit={indicator.unit} nativeUnit={indicator.nativeUnit} />
                      <RangeValueRow label="结束" point={endPoint} unit={indicator.unit} nativeUnit={indicator.nativeUnit} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : hoverState ? (
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">Hover Data</div>
              <div className="mt-2 flex items-center gap-2">
                <div className="text-xl font-semibold tracking-[-0.02em] text-slate-950">{formatDateLabel(hoverState.date)}</div>
                {hoverLocked ? (
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] uppercase tracking-[0.08em] text-slate-500">
                    已锁定
                  </span>
                ) : null}
              </div>
              <div className="mt-4 space-y-2">
                {hoverRows.map(({ indicator, point }) => (
                  <div key={indicator.indicatorId} className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-medium text-slate-900">{indicator.name}</div>
                        <div className="mt-0.5 text-[11px] leading-5 text-slate-500">{indicator.subtitle}</div>
                      </div>
                      <div className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] text-slate-500">
                        {getUnitModeLabel(indicator)}
                      </div>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3">
                      <div className="text-base font-semibold text-slate-950">{formatValue(point.value, indicator.unit)}</div>
                      <div className="text-[11px] text-slate-500">{point.observationDate}</div>
                    </div>
                    {typeof point.nativeValue === "number" && indicator.unit !== indicator.nativeUnit ? (
                      <div className="mt-1 text-[11px] leading-5 text-slate-500">原始值 {formatValue(point.nativeValue, indicator.nativeUnit)}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col justify-between">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">Hover Data</div>
                <div className="mt-3 text-lg font-semibold tracking-[-0.02em] text-slate-950">右侧读数面板</div>
              </div>
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm leading-6 text-slate-500">
                当前未选择时间点
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}

function RangeValueRow({
  label,
  point,
  unit,
  nativeUnit,
}: {
  label: string;
  point: { observationDate: string; value: number; nativeValue?: number };
  unit: string;
  nativeUnit: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.08em] text-slate-500">{label}</div>
          <div className="mt-1 text-sm font-semibold text-slate-950">{formatValue(point.value, unit)}</div>
          {typeof point.nativeValue === "number" && unit !== nativeUnit ? (
            <div className="mt-1 text-[11px] text-slate-500">原始值 {formatValue(point.nativeValue, nativeUnit)}</div>
          ) : null}
        </div>
        <div className="text-[11px] text-slate-500">{point.observationDate}</div>
      </div>
    </div>
  );
}

function StateShell({ title, detail, error }: { title: string; detail: string; error?: boolean }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="max-w-xl rounded-[28px] border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="text-2xl font-semibold text-slate-900">{title}</div>
        <p className="mt-3 text-sm leading-6 text-slate-600">{detail}</p>
        <div className={`mt-5 text-xs ${error ? "text-amber-700" : "text-sky-700"}`}>世界经济监测大盘</div>
      </div>
    </div>
  );
}

function findClosestPoint(
  series: Array<{ observationDate: string; value: number; nativeValue?: number }>,
  targetDate: string,
) {
  if (series.length === 0) {
    return null;
  }
  const target = new Date(targetDate).getTime();
  let best = series[0];
  let bestDistance = Math.abs(new Date(series[0].observationDate).getTime() - target);
  for (const point of series) {
    const distance = Math.abs(new Date(point.observationDate).getTime() - target);
    if (distance < bestDistance) {
      best = point;
      bestDistance = distance;
    }
  }
  return best;
}
