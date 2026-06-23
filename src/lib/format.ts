import type { IndicatorSummary } from "@/types/data";

const categoryColors: Record<IndicatorSummary["category"], string> = {
  rate: "#6f8cff",
  fx: "#54d2a6",
  commodity: "#f6b26b",
  equity: "#ff7d8f",
  macro: "#8bc6ff",
  volatility: "#d678ff",
};

export function formatValue(value: number, unit: string) {
  const abs = Math.abs(value);
  const fractionDigits = abs >= 1000 ? 0 : abs >= 100 ? 1 : 2;
  return `${value.toLocaleString("zh-CN", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits === 0 ? 0 : 1,
  })}${unit ? ` ${unit}` : ""}`;
}

export function formatDelta(value: number) {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(2)}%`;
}

export function formatDateLabel(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function getCategoryColor(category: IndicatorSummary["category"]) {
  return categoryColors[category];
}

export function getUnitModeLabel(indicator: Pick<IndicatorSummary, "unitMode">) {
  switch (indicator.unitMode) {
    case "converted_cny":
      return "已换算人民币";
    case "already_cny":
      return "原生人民币";
    case "already_rmb_asset":
      return "人民币资产";
    case "formula_only":
      return "公式说明";
    case "native_non_currency":
      return "保留原单位";
  }
}
