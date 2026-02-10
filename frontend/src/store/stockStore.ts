import { create } from 'zustand';
import { StockData } from '../types/api.types';

interface StockState {
  nifty50Stocks: StockData[];
  isLoading: boolean;
  error: string | null;
  
  setNifty50Stocks: (stocks: StockData[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateStockData: (symbol: string, data: Partial<StockData>) => void;
  clearError: () => void;
}

export const useStockStore = create<StockState>((set) => ({
  nifty50Stocks: [],
  isLoading: false,
  error: null,
  
  setNifty50Stocks: (stocks) => set({ nifty50Stocks: stocks }),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
  
  clearError: () => set({ error: null }),
  
  updateStockData: (symbol, data) => set((state) => ({
    nifty50Stocks: state.nifty50Stocks.map(stock => 
      stock.symbol === symbol ? { ...stock, ...data } : stock
    ),
  })),
}));
