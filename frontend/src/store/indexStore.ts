import { create } from 'zustand';
import { IndexData } from '../types/api.types';

interface IndexState {
  indices: IndexData[];
  isLoading: boolean;
  error: string | null;
  
  setIndices: (indices: IndexData[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateIndexData: (symbol: string, data: Partial<IndexData>) => void;
  clearError: () => void;
}

export const useIndexStore = create<IndexState>((set) => ({
  indices: [],
  isLoading: false,
  error: null,
  
  setIndices: (indices) => set({ indices }),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
  
  clearError: () => set({ error: null }),
  
  updateIndexData: (symbol, data) => set((state) => ({
    indices: state.indices.map(index => 
      index.symbol === symbol ? { ...index, ...data } : index
    ),
  })),
}));
