// ==========================================
// DETAIL API SERVICE
// Unified detail data for all instruments
// ==========================================

import axios, { AxiosInstance } from 'axios';
import { DetailResponse, InstrumentType } from '../types/detail.types';

const BACKEND_URL = 'https://mahshakti-market-pro-production.up.railway.app';

class DetailApi {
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
   * Get full detail for a stock/index
   */
  async getStockDetail(symbol: string): Promise<DetailResponse> {
    try {
      const response = await this.axiosInstance.get(`/api/detail/stock/${symbol}`, {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[DETAIL] Stock detail request cancelled');
      }
      throw error;
    }
  }

  /**
   * Get full detail for an option
   */
  async getOptionDetail(
    symbol: string,
    strike: number,
    optionType: 'CE' | 'PE'
  ): Promise<DetailResponse> {
    try {
      const response = await this.axiosInstance.get(
        `/api/detail/option/${symbol}/${strike}/${optionType}`,
        { signal: this.abortController.signal }
      );
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[DETAIL] Option detail request cancelled');
      }
      throw error;
    }
  }

  /**
   * Get basic LTP data (fallback for when full detail not available)
   */
  async getBasicLTP(symbol: string): Promise<any> {
    try {
      const response = await this.axiosInstance.get(`/api/ltp?symbol=${symbol}`, {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[DETAIL] Basic LTP request cancelled');
      }
      throw error;
    }
  }
}

export const detailApi = new DetailApi();
