import { create } from 'zustand';
import { OptionChainData } from '../types/api.types';

interface OptionChainState {
  selectedSymbol: string;
  optionChainData: OptionChainData[];
  underlyingPrice: number;
  expiryDate: string;
  isLoading: boolean;
  error: string | null;
  
  setSelectedSymbol: (symbol: string) => void;
  setOptionChainData: (data: OptionChainData[]) => void;
  setUnderlyingPrice: (price: number) => void;
  setExpiryDate: (date: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useOptionChainStore = create<OptionChainState>((set) => ({
  selectedSymbol: 'NIFTY',
  optionChainData: [],
  underlyingPrice: 0,
  expiryDate: '',
  isLoading: false,
  error: null,
  
  setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),
  
  setOptionChainData: (data) => set({ optionChainData: data }),
  
  setUnderlyingPrice: (price) => set({ underlyingPrice: price }),
  
  setExpiryDate: (date) => set({ expiryDate: date }),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
}));
