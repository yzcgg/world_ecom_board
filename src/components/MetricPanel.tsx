import { useMemo, useRef } from "react";
import { ArrowUpRight, CircleHelp } from "lucide-react";
import { Link } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, XAxis, YAxis } from "recharts";

import { buildYAxisScale, MINI_CHART_Y_AXIS_WIDTH } from "@/lib/chart";
import { getCategoryColor } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { IndicatorSummary, SeriesPoint } from "@/types/data";

type MetricPanelProps = {
  indicator: IndicatorSummary;
  series: SeriesPoint[];
  active: boolean;
  onActivate: (indicatorId: string) => void;
  hoverState: { ratio: number; date: string } | null;
  hoverLocked: boolean;
  selectedRange: { startDate: string; endDate: string } | null;
  onHoverStateChange: (state: { ratio: number; date: string } | null) => void;
  onHoverLockToggle: (state: { ratio: number; date: string } | null) => void;
  onSelectionPreviewChange: (state: { startDate: string; endDate: string } | null) => void;
  onSelectionChange: (state: { startDate: string; endDate: string } | null) => void;
  onSelectionClear: () => void;
};

export function MetricPanel({
  indicator,
  series,
  active,
  onActivate,
  hoverState,
  hoverLocked,
  selectedRange,
  onHoverStateChange,
  onHoverLockToggle,
  onSelectionPreviewChange,
  onSelectionChange,
  onSelectionClear,
}: MetricPanelProps) {
  const accent = getCategoryColor(indicator.category);
  const yAxis = buildYAxisScale(series.map((point) => point.value), 4);
  const dragStartRef = useRef<{ index: number; date: string } | null>(null);
  const didDragRef = useRef(false);
  const selectionOverlay = useMemo(() => buildSelectionOverlay(series, selectedRange), [selectedRange, series]);

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onActivate(indicator.indicatorId)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          onActivate(indicator.indicatorId);
        }
      }}
      className="group relative overflow-hidden rounded-sm border border-slate-200 bg-white text-left transition hover:border-slate-300"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} />
            <div className="truncate text-sm font-medium text-slate-950">{indicator.name}</div>
            <div className="text-[11px] text-slate-500">{indicator.unit}</div>
            {indicator.formula ? (
              <div className="group/formula relative flex items-center">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(event) => event.preventDefault()}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400"
                  aria-label={`${indicator.name} 计算公式`}
                >
                  <CircleHelp className="h-3.5 w-3.5" />
                </button>
                <div className="pointer-events-none absolute left-5 top-1/2 z-20 hidden w-64 -translate-y-1/2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] leading-5 text-slate-600 shadow-[0_10px_24px_rgba(15,23,42,0.06)] group-hover/formula:block">
                  {indicator.formula}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <Link
          to={`/indicator/${indicator.indicatorId}`}
          onClick={(event) => event.stopPropagation()}
          className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-500 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
          aria-label={`查看 ${indicator.name} 详情`}
        >
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <div
        className="relative h-60 px-3 pb-2 pt-1"
        onClick={(event) => event.stopPropagation()}
      >
        {selectionOverlay ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 z-0 h-[calc(100%-28px)] bg-sky-100/70"
            style={{
              left: `${selectionOverlay.startRatio * 100}%`,
              width: `${Math.max(0.6, (selectionOverlay.endRatio - selectionOverlay.startRatio) * 100)}%`,
            }}
          />
        ) : null}
        {hoverState !== null && !selectionOverlay ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 z-10 h-[calc(100%-28px)] w-px border-l border-dashed border-slate-500/60"
            style={{ left: `calc(${Math.max(0, Math.min(1, hoverState.ratio)) * 100}% - 0.5px)` }}
          />
        ) : null}
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={series}
            margin={{ top: 8, right: 8, bottom: 8, left: 0 }}
            onMouseDown={(state) => {
              const hoverIndex = getActiveIndex(state?.activeTooltipIndex, series.length);
              if (hoverIndex === null) {
                return;
              }
              dragStartRef.current = {
                index: hoverIndex,
                date: String(state?.activeLabel ?? series[hoverIndex]?.date ?? ""),
              };
              didDragRef.current = false;
            }}
            onClick={(state) => {
              if (didDragRef.current) {
                didDragRef.current = false;
                return;
              }
              if (selectedRange) {
                onSelectionClear();
                return;
              }
              if (hoverLocked) {
                onHoverLockToggle(null);
                return;
              }
              if (typeof state?.activeTooltipIndex === "number" && series.length > 1) {
                onHoverLockToggle({
                  ratio: state.activeTooltipIndex / (series.length - 1),
                  date: String(state.activeLabel ?? series[state.activeTooltipIndex]?.date ?? ""),
                });
                return;
              }
              if (series.length === 1) {
                onHoverLockToggle({ ratio: 0.5, date: series[0]?.date ?? "" });
              }
            }}
            onMouseMove={(state) => {
              const hoverIndex = getActiveIndex(state?.activeTooltipIndex, series.length);
              if (dragStartRef.current && hoverIndex !== null) {
                const startIndex = dragStartRef.current.index;
                const currentDate = String(state?.activeLabel ?? series[hoverIndex]?.date ?? "");
                onSelectionPreviewChange(normalizeRange(dragStartRef.current.date, currentDate));
                didDragRef.current = Math.abs(hoverIndex - startIndex) > 0;
              }
              if (hoverLocked) {
                return;
              }
              if (typeof state?.activeTooltipIndex === "number" && series.length > 1) {
                onHoverStateChange({
                  ratio: state.activeTooltipIndex / (series.length - 1),
                  date: String(state.activeLabel ?? series[state.activeTooltipIndex]?.date ?? ""),
                });
                return;
              }
              if (series.length === 1) {
                onHoverStateChange({ ratio: 0.5, date: series[0]?.date ?? "" });
              }
            }}
            onMouseLeave={() => {
              if (dragStartRef.current) {
                onSelectionPreviewChange(null);
                dragStartRef.current = null;
                didDragRef.current = false;
              }
              if (!hoverLocked) {
                onHoverStateChange(null);
              }
            }}
            onMouseUp={(state) => {
              const hoverIndex = getActiveIndex(state?.activeTooltipIndex, series.length);
              if (!dragStartRef.current) {
                return;
              }
              if (hoverIndex === null || !didDragRef.current) {
                onSelectionPreviewChange(null);
                dragStartRef.current = null;
                return;
              }
              const currentDate = String(state?.activeLabel ?? series[hoverIndex]?.date ?? "");
              onSelectionChange(normalizeRange(dragStartRef.current.date, currentDate));
              dragStartRef.current = null;
            }}
          >
            <CartesianGrid vertical={false} stroke="#d7dee7" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 10 }}
              tickFormatter={(value) => String(value).slice(2, 7)}
              minTickGap={20}
            />
            <YAxis
              domain={yAxis.domain}
              ticks={yAxis.ticks}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748b", fontSize: 10 }}
              width={MINI_CHART_Y_AXIS_WIDTH}
              tickMargin={4}
              interval={0}
              tickFormatter={yAxis.formatTick}
            />
            <Line type="monotone" dataKey="value" stroke={accent} strokeWidth={2.3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}

function getActiveIndex(activeTooltipIndex: number | undefined, seriesLength: number) {
  if (typeof activeTooltipIndex === "number" && activeTooltipIndex >= 0 && activeTooltipIndex < seriesLength) {
    return activeTooltipIndex;
  }
  if (seriesLength === 1) {
    return 0;
  }
  return null;
}

function normalizeRange(dateA: string, dateB: string) {
  return new Date(dateA).getTime() <= new Date(dateB).getTime()
    ? { startDate: dateA, endDate: dateB }
    : { startDate: dateB, endDate: dateA };
}

function buildSelectionOverlay(series: SeriesPoint[], selectedRange: { startDate: string; endDate: string } | null) {
  if (!selectedRange || series.length === 0) {
    return null;
  }
  const startRatio = getRatioForDate(series, selectedRange.startDate);
  const endRatio = getRatioForDate(series, selectedRange.endDate);
  return startRatio <= endRatio ? { startRatio, endRatio } : { startRatio: endRatio, endRatio: startRatio };
}

function getRatioForDate(series: SeriesPoint[], targetDate: string) {
  if (series.length <= 1) {
    return 0;
  }
  const target = new Date(targetDate).getTime();
  let bestIndex = 0;
  let bestDistance = Math.abs(new Date(series[0]?.date ?? targetDate).getTime() - target);
  for (let index = 1; index < series.length; index += 1) {
    const distance = Math.abs(new Date(series[index]?.date ?? targetDate).getTime() - target);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }
  return bestIndex / (series.length - 1);
}
