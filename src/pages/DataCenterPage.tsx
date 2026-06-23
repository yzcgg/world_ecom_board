import type { ReactNode } from "react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileStack, HardDriveDownload, ShieldAlert } from "lucide-react";

import { getUnitModeLabel } from "@/lib/format";
import { useBoardStore } from "@/store/useBoardStore";

export default function DataCenterPage() {
  const { data, load } = useBoardStore();

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-8 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <Link to="/" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-600 shadow-sm">
          <ArrowLeft className="h-4 w-4" />
          返回大盘
        </Link>

        <section className="rounded-3xl border border-slate-200 bg-white px-6 py-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-slate-500">Data Center</div>
          <div className="mt-3 max-w-3xl text-3xl font-semibold tracking-[-0.04em] text-slate-950">
            本地数据仓与指标口径总览
          </div>
          <div className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
            这里展示当前静态大盘实际使用的数据覆盖范围、来源口径以及本地同步方式，方便判断哪些指标可直接比较，哪些指标需要结合公式理解。
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <SummaryCard icon={<HardDriveDownload className="h-5 w-5" />} label="最近同步" value={new Date(data.generatedAt).toLocaleString("zh-CN")} />
          <SummaryCard icon={<FileStack className="h-5 w-5" />} label="观测值总量" value={`${data.summary.observationCount.toLocaleString("zh-CN")} 条`} />
          <SummaryCard icon={<ShieldAlert className="h-5 w-5" />} label="人民币友好口径" value={`${data.summary.cnyFriendlyCount} 个`} />
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <div className="border-b border-slate-200 px-6 py-4 text-base font-semibold tracking-[-0.02em] text-slate-950">指标覆盖明细</div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">指标</th>
                  <th className="px-6 py-4 font-medium">频率</th>
                  <th className="px-6 py-4 font-medium">覆盖区间</th>
                  <th className="px-6 py-4 font-medium">来源</th>
                  <th className="px-6 py-4 font-medium">展示口径</th>
                  <th className="px-6 py-4 font-medium">公式说明</th>
                </tr>
              </thead>
              <tbody>
                {data.indicators.map((indicator) => (
                  <tr key={indicator.indicatorId} className="border-t border-slate-100 text-slate-700">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{indicator.name}</div>
                      <div className="mt-1 text-xs leading-5 text-slate-500">{indicator.subtitle}</div>
                    </td>
                    <td className="px-6 py-4">{indicator.frequency === "daily" ? "日度" : "月度"}</td>
                    <td className="px-6 py-4">{indicator.coverageStart} - {indicator.coverageEnd}</td>
                    <td className="px-6 py-4">{indicator.source}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{getUnitModeLabel(indicator)}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {indicator.unit}
                        {indicator.unit !== indicator.nativeUnit ? ` · 原始 ${indicator.nativeUnit}` : ""}
                        {indicator.isProxy ? " · 代理序列" : ""}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs leading-6 text-slate-600">{indicator.formula}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-7 text-slate-600 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          <p>本地原始抓取文件位于 `data/raw/fred/`，标准化结果位于 `data/curated/`，前端运行时读取 `public/data/dashboard.json`。</p>
          <p>执行同步命令：`go run ./cmd/syncdata`。该命令会覆盖导出文件，并保留最新的原始 CSV 快照。</p>
        </section>
      </div>
    </div>
  );
}

function SummaryCard({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span className="text-slate-700">{icon}</span>
        {label}
      </div>
      <div className="mt-3 text-lg font-medium tracking-[-0.02em] text-slate-950">{value}</div>
    </div>
  );
}
