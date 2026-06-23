export type YAxisScale = {
  domain: [number, number];
  ticks: number[];
  formatTick: (value: number) => string;
};

export const MINI_CHART_Y_AXIS_WIDTH = 46;
export const DETAIL_CHART_Y_AXIS_WIDTH = 60;

export function buildYAxisScale(values: number[], tickCount = 4): YAxisScale {
  const safeValues = values.filter((value) => Number.isFinite(value));
  if (safeValues.length === 0) {
    return {
      domain: [0, 1],
      ticks: [0, 0.5, 1],
      formatTick: (value) => `${value}`,
    };
  }

  let min = Math.min(...safeValues);
  let max = Math.max(...safeValues);

  if (min === max) {
    const padding = Math.abs(min || 1) * 0.12;
    min -= padding;
    max += padding;
  }

  const range = max - min;
  const padding = range * 0.08;
  const paddedMin = min - padding;
  const paddedMax = max + padding;
  const step = getNiceStep((paddedMax - paddedMin) / Math.max(tickCount - 1, 1));
  const domainMin = Math.floor(paddedMin / step) * step;
  const domainMax = Math.ceil(paddedMax / step) * step;
  const totalTicks = Math.max(2, Math.round((domainMax - domainMin) / step) + 1);
  const ticks = Array.from({ length: totalTicks }, (_, index) => roundTo(domainMin + step * index, step));
  const decimals = getDecimalPlaces(step);

  return {
    domain: [ticks[0], ticks[ticks.length - 1]],
    ticks,
    formatTick: (value) => formatTickValue(value, decimals),
  };
}

function getNiceStep(targetStep: number) {
  if (!Number.isFinite(targetStep) || targetStep <= 0) {
    return 1;
  }
  const magnitude = 10 ** Math.floor(Math.log10(targetStep));
  const normalized = targetStep / magnitude;

  if (normalized <= 1) {
    return magnitude;
  }
  if (normalized <= 2) {
    return 2 * magnitude;
  }
  if (normalized <= 5) {
    return 5 * magnitude;
  }
  return 10 * magnitude;
}

function getDecimalPlaces(step: number) {
  if (step >= 1) {
    return 0;
  }
  return Math.min(4, Math.max(1, Math.ceil(-Math.log10(step))));
}

function roundTo(value: number, step: number) {
  const decimals = getDecimalPlaces(step) + 1;
  return Number(value.toFixed(decimals));
}

function formatTickValue(value: number, decimals: number) {
  const abs = Math.abs(value);
  if (abs >= 1000) {
    const compact = value / 1000;
    return `${trimZeros(compact.toFixed(compact >= 100 ? 0 : 1))}k`;
  }
  return trimZeros(value.toFixed(decimals));
}

function trimZeros(value: string) {
  return value.replace(/\.0+$|(\.\d*[1-9])0+$/, "$1");
}
