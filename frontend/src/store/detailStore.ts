// ==========================================
// DETAIL STORE (Zustand)
// State management for detail screen
// ==========================================

import { create } from 'zustand';
import { DetailResponse, DetailSource, InstrumentType } from '../types/detail.types';

interface DetailState {
  // Current detail data
  detailData: DetailResponse | null;
  isLoading: boolean;
  error: string | null;

  // Navigation context
  source: DetailSource | null;
  symbol: string | null;
  instrumentType: InstrumentType | null;
  strike: number | null;
  optionType: 'CE' | 'PE' | null;

  // Collapsed sections
  collapsedSections: {
    price: boolean;
    signal: boolean;
    technical: boolean;
    risk: boolean;
    institutional: boolean;
  };

  // Actions
  setDetailData: (data: DetailResponse | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setNavigationContext: (
    source: DetailSource,
    symbol: string,
    instrumentType: InstrumentType,
    strike?: number,
    optionType?: 'CE' | 'PE'
  ) => void;
  toggleSection: (section: keyof DetailState['collapsedSections']) => void;
  resetDetail: () => void;
}

export const useDetailStore = create<DetailState>((set) => ({
  // Current detail data
  detailData: null,
  isLoading: false,
  error: null,

  // Navigation context
  source: null,
  symbol: null,
  instrumentType: null,
  strike: null,
  optionType: null,

  // Collapsed sections (all expanded by default)
  collapsedSections: {
    price: false,
    signal: false,
    technical: false,
    risk: false,
    institutional: false,
  },

  // Actions
  setDetailData: (data) => set({ detailData: data }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setNavigationContext: (source, symbol, instrumentType, strike, optionType) =>
    set({
      source,
      symbol,
      instrumentType,
      strike: strike || null,
      optionType: optionType || null,
    }),
  toggleSection: (section) =>
    set((state) => ({
      collapsedSections: {
        ...state.collapsedSections,
        [section]: !state.collapsedSections[section],
      },
    })),
  resetDetail: () =>
    set({
      detailData: null,
      error: null,
      source: null,
      symbol: null,
      instrumentType: null,
      strike: null,
      optionType: null,
    }),
}));
