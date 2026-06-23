import type { ReactNode } from "react";
import { DatabaseZap, Globe2, LayoutGrid, RefreshCw } from "lucide-react";
import { Link, NavLink } from "react-router-dom";

import { cn } from "@/lib/utils";
import type { DashboardData, RangeKey } from "@/types/data";

const ranges: RangeKey[] = ["6M", "1Y", "5Y", "20Y", "MAX"];

type TopBarProps = {
  data: DashboardData;
  range: RangeKey;
  onRangeChange: (range: RangeKey) => void;
};

export function TopBar({ data, range, onRangeChange }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-xl">
      <div className="mx-auto max-w-[1720px] px-4 py-4 lg:px-5">
        <div className="rounded-3xl border border-slate-200 bg-white/95 px-5 py-4 shadow-[0_10px_24px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="min-w-0 space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-slate-600">
                  <Globe2 className="h-3.5 w-3.5" />
                  Macro Board
                </div>
                <h1 className="text-3xl font-semibold tracking-[-0.03em] text-slate-950 lg:text-[2.1rem]">世界经济监测大盘</h1>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
                <StatusBadge
                  icon={<DatabaseZap className="h-4 w-4" />}
                  label={`${data.summary.indicatorCount} 个指标`}
                  detail={`${data.summary.observationCount.toLocaleString("zh-CN")} 条观测`}
                />
                <StatusBadge
                  icon={<RefreshCw className="h-4 w-4" />}
                  label="最近同步"
                  detail={new Date(data.generatedAt).toLocaleString("zh-CN")}
                />
                <StatusBadge
                  icon={<LayoutGrid className="h-4 w-4" />}
                  label={`${data.summary.proxyCount} 个代理序列`}
                  detail={`${data.summary.rangeStart} - ${data.summary.rangeEnd}`}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-3 lg:flex-row lg:items-center lg:justify-between">
              <nav className="flex flex-wrap items-center gap-2">
                {ranges.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onRangeChange(item)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition active:translate-y-px",
                      range === item
                        ? "border-slate-950 bg-slate-950 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                    )}
                  >
                    {item}
                  </button>
                ))}
              </nav>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <nav className="flex items-center gap-2 text-sm text-slate-600">
                  <NavLink to="/" end className={({ isActive }) => navClassName(isActive)}>
                    大盘首页
                  </NavLink>
                  <NavLink to="/data-center" className={({ isActive }) => navClassName(isActive)}>
                    数据中心
                  </NavLink>
                  <Link to="/indicator/fed_rate" className={navClassName(false)}>
                    指标详情
                  </Link>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function StatusBadge({ icon, label, detail }: { icon: ReactNode; label: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
        <span className="text-slate-700">{icon}</span>
        {label}
      </div>
      <div className="mt-1 text-xs leading-5 text-slate-500">{detail}</div>
    </div>
  );
}

function navClassName(isActive: boolean) {
  return cn(
    "rounded-full border px-3 py-1.5 transition active:translate-y-px",
    isActive
      ? "border-slate-950 bg-slate-950 text-white"
      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
  );
}
