import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { buildYAxisScale, DETAIL_CHART_Y_AXIS_WIDTH } from "@/lib/chart";
import { formatDateLabel, formatValue, getCategoryColor, getUnitModeLabel } from "@/lib/format";
import { filterSeriesByRange, groupObservations, toSeriesPoints } from "@/lib/series";
import { useBoardStore } from "@/store/useBoardStore";

export default function IndicatorPage() {
  const { indicatorId = "" } = useParams();
  const { data, load } = useBoardStore();

  useEffect(() => {
    void load();
  }, [load]);

  const indicator = data?.indicators.find((item) => item.indicatorId === indicatorId) ?? null;
  const grouped = useMemo(() => (data ? groupObservations(data) : {}), [data]);
  const series = indicator ? toSeriesPoints(filterSeriesByRange(grouped[indicator.indicatorId] ?? [], "MAX")) : [];
  const yAxis = useMemo(() => buildYAxisScale(series.map((point) => point.value), 5), [series]);

  if (!indicator) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 text-center">
        <div>
          <div className="text-xl text-slate-900">找不到该指标</div>
          <Link to="/" className="mt-4 inline-flex rounded-full bg-slate-900 px-4 py-2 text-sm text-white">
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 shadow-sm">
          <ArrowLeft className="h-4 w-4" />
          返回大盘
        </Link>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">{indicator.subtitle}</div>
              <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-slate-950">{indicator.name}</h1>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{indicator.description}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
              <div className="text-[11px] uppercase tracking-[0.12em] text-slate-500">Latest</div>
              <div className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-slate-950">{formatValue(indicator.lastValue, indicator.unit)}</div>
              {indicator.unit !== indicator.nativeUnit ? (
                <div className="mt-2 text-sm text-slate-500">原始值 {formatValue(indicator.nativeLastValue, indicator.nativeUnit)}</div>
              ) : null}
            </div>
          </div>

          <div className="mt-6 h-[420px] rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 12, right: 16, bottom: 6, left: 8 }}>
                <CartesianGrid vertical={false} stroke="#d7dee7" strokeDasharray="3 3" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} tickFormatter={(value) => String(value).slice(0, 7)} minTickGap={32} />
                <YAxis domain={yAxis.domain} ticks={yAxis.ticks} axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} tickFormatter={yAxis.formatTick} width={DETAIL_CHART_Y_AXIS_WIDTH} tickMargin={8} interval={0} />
                <Tooltip
                  contentStyle={{ borderRadius: 18, backgroundColor: "rgba(255,255,255,0.96)", borderColor: "#e2e8f0", color: "#0f172a" }}
                  labelFormatter={(value) => formatDateLabel(String(value))}
                  formatter={(value: number) => [formatValue(value, indicator.unit), indicator.name]}
                />
                <Line type="monotone" dataKey="value" stroke={getCategoryColor(indicator.category)} strokeWidth={2.4} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <InfoCard label="数据频率" value={indicator.frequency === "daily" ? "日度" : "月度"} />
          <InfoCard label="展示口径" value={getUnitModeLabel(indicator)} />
          <InfoCard label="覆盖区间" value={`${indicator.coverageStart} - ${indicator.coverageEnd}`} />
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <div className="grid gap-4 lg:grid-cols-3">
            <InfoCard label="展示单位" value={indicator.unit} />
            <InfoCard label="原始单位" value={indicator.nativeUnit} />
            <InfoCard label="样本点数" value={`${indicator.points.toLocaleString("zh-CN")} 条`} />
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <h2 className="text-lg font-semibold tracking-[-0.02em] text-slate-950">人民币口径说明</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">{indicator.unitExplanation}</p>
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
            计算公式：{indicator.formula}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.02em] text-slate-950">来源说明</h2>
              <p className="mt-2 text-sm text-slate-600">当前页面显示的是本地离线同步后的静态数据。外部源仅在同步脚本运行时访问。</p>
            </div>
            <a
              href={indicator.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              原始来源
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.035)]">
      <div className="text-[11px] uppercase tracking-[0.12em] text-slate-500">{label}</div>
      <div className="mt-2 text-base font-medium text-slate-950">{value}</div>
    </div>
  );
}
