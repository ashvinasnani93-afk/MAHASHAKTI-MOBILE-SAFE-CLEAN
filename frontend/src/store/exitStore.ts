// ==========================================
// EXIT ENGINE STORE (Zustand)
// State management for exit engine
// ==========================================

import { create } from 'zustand';
import { PositionStatus, DisciplineAlert, ExitStatus } from '../types/exit.types';

interface ExitState {
  // Positions
  positions: PositionStatus[];
  isLoading: boolean;
  error: string | null;

  // Alerts
  alerts: DisciplineAlert[];

  // Last updated
  lastUpdated: string | null;

  // Actions
  setPositions: (positions: PositionStatus[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setAlerts: (alerts: DisciplineAlert[]) => void;
  setLastUpdated: (timestamp: string) => void;
  getPositionById: (id: string) => PositionStatus | undefined;
  resetExit: () => void;
}

export const useExitStore = create<ExitState>((set, get) => ({
  // Positions
  positions: [],
  isLoading: false,
  error: null,

  // Alerts
  alerts: [],

  // Last updated
  lastUpdated: null,

  // Actions
  setPositions: (positions) => set({ positions }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  setAlerts: (alerts) => set({ alerts }),
  setLastUpdated: (timestamp) => set({ lastUpdated: timestamp }),
  getPositionById: (id) => get().positions.find((p) => p.id === id),
  resetExit: () =>
    set({
      positions: [],
      alerts: [],
      error: null,
    }),
}));
