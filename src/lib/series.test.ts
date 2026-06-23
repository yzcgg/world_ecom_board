import { describe, expect, it } from "vitest";

import { buildComparisonRows, filterSeriesByRange } from "@/lib/series";
import type { DashboardData } from "@/types/data";

const dashboardFixture: DashboardData = {
  generatedAt: "2026-06-23T00:00:00Z",
  summary: {
    indicatorCount: 2,
    observationCount: 4,
    rangeStart: "2025-01-01",
    rangeEnd: "2026-06-01",
    proxyCount: 0,
    cnyFriendlyCount: 0,
  },
  indicators: [],
  observations: [
    { indicatorId: "fed_rate", observationDate: "2025-01-01", value: 100, frequency: "daily", source: "FRED" },
    { indicatorId: "fed_rate", observationDate: "2026-01-01", value: 110, frequency: "daily", source: "FRED" },
    { indicatorId: "gold", observationDate: "2025-01-01", value: 200, frequency: "monthly", source: "FRED" },
    { indicatorId: "gold", observationDate: "2026-01-01", value: 250, frequency: "monthly", source: "FRED" },
  ],
  events: [],
};

describe("series helpers", () => {
  it("按时间范围过滤序列", () => {
    const filtered = filterSeriesByRange(dashboardFixture.observations.filter((item) => item.indicatorId === "fed_rate"), "6M");
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.observationDate).toBe("2026-01-01");
  });

  it("构建归一化对比数据", () => {
    const rows = buildComparisonRows(dashboardFixture, ["fed_rate", "gold"], "MAX");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.fed_rate).toBe(100);
    expect(rows[1]?.gold).toBe(125);
  });
});
