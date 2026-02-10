import { create } from 'zustand';
import { Signal, OptionStrikeSignal } from '../types/api.types';

interface SignalState {
  stockSignals: Signal[];
  optionSignals: OptionStrikeSignal[];
  isLoading: boolean;
  error: string | null;
  
  setStockSignals: (signals: Signal[]) => void;
  setOptionSignals: (signals: OptionStrikeSignal[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  addStockSignal: (signal: Signal) => void;
  addOptionSignal: (signal: OptionStrikeSignal) => void;
}

export const useSignalStore = create<SignalState>((set) => ({
  stockSignals: [],
  optionSignals: [],
  isLoading: false,
  error: null,
  
  setStockSignals: (signals) => set({ stockSignals: signals }),
  
  setOptionSignals: (signals) => set({ optionSignals: signals }),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
  
  addStockSignal: (signal) => set((state) => ({
    stockSignals: [signal, ...state.stockSignals],
  })),
  
  addOptionSignal: (signal) => set((state) => ({
    optionSignals: [signal, ...state.optionSignals],
  })),
}));
