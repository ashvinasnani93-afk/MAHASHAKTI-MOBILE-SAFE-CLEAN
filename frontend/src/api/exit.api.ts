// ==========================================
// EXIT ENGINE API SERVICE
// Position tracking and exit signals
// ==========================================

import axios, { AxiosInstance } from 'axios';
import { ExitEngineResponse, PositionStatus } from '../types/exit.types';

const BACKEND_URL = 'https://mahshakti-market-pro-production.up.railway.app';

class ExitApi {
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
   * Get all active positions with exit status
   */
  async getPositions(): Promise<ExitEngineResponse> {
    try {
      const response = await this.axiosInstance.get('/api/exit/positions', {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[EXIT] Positions request cancelled');
      }
      throw error;
    }
  }

  /**
   * Get exit status for a specific position
   */
  async getPositionStatus(positionId: string): Promise<PositionStatus> {
    try {
      const response = await this.axiosInstance.get(`/api/exit/position/${positionId}`, {
        signal: this.abortController.signal,
      });
      return response.data;
    } catch (error: any) {
      if (error.name === 'CanceledError') {
        console.log('[EXIT] Position status request cancelled');
      }
      throw error;
    }
  }
}

export const exitApi = new ExitApi();
