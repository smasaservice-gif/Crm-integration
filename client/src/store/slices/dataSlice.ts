import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { DataSource, DataSourceStatus } from '../../types';

interface DataState {
  dataSources: DataSource[];
  currentDataSource: DataSource | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string;
    type: string;
    status: DataSourceStatus | null;
  };
}

const initialState: DataState = {
  dataSources: [],
  currentDataSource: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
  filters: {
    search: '',
    type: '',
    status: null,
  },
};

const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {
    setDataSources: (state, action: PayloadAction<DataSource[]>) => {
      state.dataSources = action.payload;
    },
    addDataSource: (state, action: PayloadAction<DataSource>) => {
      state.dataSources.unshift(action.payload);
    },
    updateDataSource: (state, action: PayloadAction<DataSource>) => {
      const index = state.dataSources.findIndex(ds => ds.id === action.payload.id);
      if (index !== -1) {
        state.dataSources[index] = action.payload;
      }
    },
    removeDataSource: (state, action: PayloadAction<string>) => {
      state.dataSources = state.dataSources.filter(ds => ds.id !== action.payload);
    },
    setCurrentDataSource: (state, action: PayloadAction<DataSource | null>) => {
      state.currentDataSource = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setPagination: (state, action: PayloadAction<{
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    }>) => {
      state.pagination = action.payload;
    },
    setFilters: (state, action: PayloadAction<{
      search?: string;
      type?: string;
      status?: DataSourceStatus | null;
    }>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {
        search: '',
        type: '',
        status: null,
      };
    },
  },
});

export const {
  setDataSources,
  addDataSource,
  updateDataSource,
  removeDataSource,
  setCurrentDataSource,
  setLoading,
  setError,
  setPagination,
  setFilters,
  clearFilters,
} = dataSlice.actions;

export default dataSlice.reducer;

