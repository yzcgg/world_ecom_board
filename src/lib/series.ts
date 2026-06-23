import type { DashboardData, EventMarker, ObservationPoint, RangeKey, SeriesPoint } from "@/types/data";

const RANGE_MONTHS: Record<Exclude<RangeKey, "MAX">, number> = {
  "6M": 6,
  "1Y": 12,
  "5Y": 60,
  "20Y": 240,
};

export function groupObservations(data: DashboardData) {
  return data.observations.reduce<Record<string, ObservationPoint[]>>((acc, row) => {
    acc[row.indicatorId] ??= [];
    acc[row.indicatorId].push(row);
    return acc;
  }, {});
}

export function filterSeriesByRange(series: ObservationPoint[], range: RangeKey): ObservationPoint[] {
  if (range === "MAX" || series.length === 0) {
    return series;
  }
  const lastDate = new Date(series[series.length - 1].observationDate);
  const cutoff = new Date(lastDate);
  cutoff.setMonth(cutoff.getMonth() - RANGE_MONTHS[range]);
  return series.filter((point) => new Date(point.observationDate) >= cutoff);
}

export function toSeriesPoints(series: ObservationPoint[]): SeriesPoint[] {
  return series.map((point) => ({
    date: point.observationDate,
    value: point.value,
  }));
}

export function buildComparisonRows(data: DashboardData, indicatorIds: string[], range: RangeKey) {
  const grouped = groupObservations(data);
  const selected = indicatorIds.map((indicatorId) => ({
    indicatorId,
    rows: normalizeSeries(filterSeriesByRange(grouped[indicatorId] ?? [], range)),
  }));
  const dates = Array.from(new Set(selected.flatMap((item) => item.rows.map((row) => row.date)))).sort();

  return dates.map((date) => {
    const row: Record<string, number | string | undefined> = { date };
    selected.forEach((item) => {
      row[item.indicatorId] = item.rows.find((entry) => entry.date === date)?.value;
    });
    return row;
  });
}

export function findVisibleEvents(events: EventMarker[], range: RangeKey, endDate: string) {
  if (range === "MAX") {
    return events;
  }
  const pivot = new Date(endDate);
  const cutoff = new Date(pivot);
  cutoff.setMonth(cutoff.getMonth() - RANGE_MONTHS[range]);
  return events.filter((event) => new Date(event.startDate) >= cutoff);
}

function normalizeSeries(series: ObservationPoint[]) {
  if (series.length === 0) {
    return [];
  }
  const base = series[0].value || 1;
  return series.map((point) => ({
    date: point.observationDate,
    value: Number(((point.value / base) * 100).toFixed(2)),
  }));
}
