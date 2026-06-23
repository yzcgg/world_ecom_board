import { create } from "zustand";

import type { DashboardData, RangeKey } from "@/types/data";

type BoardState = {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  range: RangeKey;
  focusIds: string[];
  setRange: (range: RangeKey) => void;
  setFocusIds: (focusIds: string[]) => void;
  load: () => Promise<void>;
};

const DEFAULT_FOCUS = ["fed_rate", "gold", "usdcny", "nasdaq"];

export const useBoardStore = create<BoardState>((set, get) => ({
  data: null,
  loading: false,
  error: null,
  range: "5Y",
  focusIds: DEFAULT_FOCUS,
  setRange: (range) => set({ range }),
  setFocusIds: (focusIds) => set({ focusIds }),
  load: async () => {
    if (get().loading || get().data) {
      return;
    }
    set({ loading: true, error: null });
    try {
      const response = await fetch("/data/dashboard.json");
      if (!response.ok) {
        throw new Error(`数据读取失败：${response.status}`);
      }
      const data = (await response.json()) as DashboardData;
      set({ data, loading: false });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : "未知错误",
      });
    }
  },
}));
