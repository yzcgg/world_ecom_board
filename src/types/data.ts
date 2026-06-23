export type RangeKey = "6M" | "1Y" | "5Y" | "20Y" | "MAX";

export type IndicatorSummary = {
  indicatorId: string;
  name: string;
  subtitle: string;
  category: "rate" | "fx" | "commodity" | "equity" | "macro" | "volatility";
  unit: string;
  nativeUnit: string;
  unitMode: "converted_cny" | "already_cny" | "already_rmb_asset" | "formula_only" | "native_non_currency";
  formula: string;
  unitExplanation: string;
  frequency: "daily" | "monthly" | "quarterly";
  source: string;
  sourceUrl: string;
  coverageStart: string;
  coverageEnd: string;
  points: number;
  lastValue: number;
  nativeLastValue: number;
  previousValue: number;
  changePercent: number;
  isProxy: boolean;
  description: string;
};

export type ObservationPoint = {
  indicatorId: string;
  observationDate: string;
  value: number;
  nativeValue?: number;
  frequency: "daily" | "monthly" | "quarterly";
  source: string;
};

export type EventMarker = {
  eventId: string;
  title: string;
  startDate: string;
  endDate?: string;
  category: "policy" | "crisis" | "public_health" | "geopolitics";
  description: string;
};

export type DashboardData = {
  generatedAt: string;
  summary: {
    indicatorCount: number;
    observationCount: number;
    rangeStart: string;
    rangeEnd: string;
    proxyCount: number;
    cnyFriendlyCount: number;
  };
  indicators: IndicatorSummary[];
  observations: ObservationPoint[];
  events: EventMarker[];
};

export type SeriesPoint = {
  date: string;
  value: number;
};
