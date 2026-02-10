// ==========================================
// SCANNER STORE (Zustand)
// State management for scanner module
// FINAL: 5-tab structure
// ==========================================

import { create } from 'zustand';
import { ScannerTab } from '../types/scanner.types';

interface ScannerState {
  // Active tab - default to INTRADAY_STOCKS
  activeTab: ScannerTab;
  setActiveTab: (tab: ScannerTab) => void;

  // Reset
  resetScanner: () => void;
}

export const useScannerStore = create<ScannerState>((set) => ({
  // Active tab - INTRADAY_STOCKS is default
  activeTab: 'INTRADAY_STOCKS',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // Reset
  resetScanner: () => set({ activeTab: 'INTRADAY_STOCKS' }),
}));
