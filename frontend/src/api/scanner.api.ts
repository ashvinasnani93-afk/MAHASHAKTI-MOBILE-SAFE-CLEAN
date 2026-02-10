// ==========================================
// SCANNER API SERVICE
// All scanner-related API calls
// ==========================================

import axios, { AxiosInstance } from 'axios';
import {
  IndexMomentumItem,
  OptionBlastItem,
  StockMomentumItem,
  ScannerResponse,
} from '../types/scanner.types';

const BACKEND_URL = 'https://mahshakti-market-pro-production.up.railway.app';

class ScannerApi {
  private axiosInstance: AxiosInstance;
  private abortController: AbortController;

  constructor() {
    this.abortController = new AbortController();
    this.axiosInstance = axios.create({
      baseURL: BACKEND_URL,
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  /**
   * Cancel all pending requests
   */
  cancelAll() {
    this.abortController.abort();
    this.abortController = new AbortController();
  }

  /**
   * Get Index Momentum Scanner results
   * Returns indices with signals != WAIT
   */
  async getIndexMomentum(): Promise<ScannerResponse<IndexMomentumItem>> {
    try {
      const response = await this.axiosInstance.get('/api/scanner/index-momentum', {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[SCANNER] Index momentum request cancelled');
      }
      throw error;
    }
  }

  /**
   * Get Option Blast Scanner results
   * Returns explosive option contracts
   */
  async getOptionBlast(): Promise<ScannerResponse<OptionBlastItem>> {
    try {
      const response = await this.axiosInstance.get('/api/scanner/option-blast', {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[SCANNER] Option blast request cancelled');
      }
      throw error;
    }
  }

  /**
   * Get Stock Momentum Scanner results
   * Returns stocks with significant momentum
   */
  async getStockMomentum(): Promise<ScannerResponse<StockMomentumItem>> {
    try {
      const response = await this.axiosInstance.get('/api/scanner/stock-momentum', {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[SCANNER] Stock momentum request cancelled');
      }
      throw error;
    }
  }
}

export const scannerApi = new ScannerApi();
