import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { AnalyticsOverview, PerformanceMetrics, HotspotData } from '../../types';

interface AnalyticsState {
  overview: AnalyticsOverview | null;
  performance: PerformanceMetrics | null;
  hotspots: HotspotData | null;
  loading: {
    overview: boolean;
    performance: boolean;
    hotspots: boolean;
  };
  error: string | null;
  dateRange: {
    startDate: string | null;
    endDate: string | null;
  };
}

const initialState: AnalyticsState = {
  overview: null,
  performance: null,
  hotspots: null,
  loading: {
    overview: false,
    performance: false,
    hotspots: false,
  },
  error: null,
  dateRange: {
    startDate: null,
    endDate: null,
  },
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    setOverview: (state, action: PayloadAction<AnalyticsOverview>) => {
      state.overview = action.payload;
    },
    setPerformance: (state, action: PayloadAction<PerformanceMetrics>) => {
      state.performance = action.payload;
    },
    setHotspots: (state, action: PayloadAction<HotspotData>) => {
      state.hotspots = action.payload;
    },
    setLoading: (state, action: PayloadAction<{ key: keyof AnalyticsState['loading']; loading: boolean }>) => {
      state.loading[action.payload.key] = action.payload.loading;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setDateRange: (state, action: PayloadAction<{ startDate: string | null; endDate: string | null }>) => {
      state.dateRange = action.payload;
    },
    clearAnalytics: (state) => {
      state.overview = null;
      state.performance = null;
      state.hotspots = null;
      state.error = null;
    },
  },
});

export const {
  setOverview,
  setPerformance,
  setHotspots,
  setLoading,
  setError,
  setDateRange,
  clearAnalytics,
} = analyticsSlice.actions;

export default analyticsSlice.reducer;

