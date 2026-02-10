import { create } from 'zustand';
import { IndexData, StockData } from '../types/api.types';

interface MarketState {
  indices: IndexData[];
  nifty50Stocks: StockData[];
  isLoading: boolean;
  error: string | null;
  
  setIndices: (indices: IndexData[]) => void;
  setNifty50Stocks: (stocks: StockData[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateIndexData: (symbol: string, data: Partial<IndexData>) => void;
  updateStockData: (symbol: string, data: Partial<StockData>) => void;
}

export const useMarketStore = create<MarketState>((set) => ({
  indices: [],
  nifty50Stocks: [],
  isLoading: false,
  error: null,
  
  setIndices: (indices) => set({ indices }),
  
  setNifty50Stocks: (stocks) => set({ nifty50Stocks: stocks }),
  
  setLoading: (loading) => set({ isLoading: loading }),
  
  setError: (error) => set({ error }),
  
  updateIndexData: (symbol, data) => set((state) => ({
    indices: state.indices.map(index => 
      index.symbol === symbol ? { ...index, ...data } : index
    ),
  })),
  
  updateStockData: (symbol, data) => set((state) => ({
    nifty50Stocks: state.nifty50Stocks.map(stock => 
      stock.symbol === symbol ? { ...stock, ...data } : stock
    ),
  })),
}));
