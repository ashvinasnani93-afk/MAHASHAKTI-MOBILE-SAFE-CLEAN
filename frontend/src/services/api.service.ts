import axios, { AxiosInstance, AxiosError } from 'axios';
import Constants from 'expo-constants';

// Use environment variable with fallback to Railway backend
const BACKEND_URL = 'https://mahshakti-market-pro-production.up.railway.app';

class ApiService {
  private axiosInstance: AxiosInstance;
  private abortControllers: Map<string, AbortController> = new Map();

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: BACKEND_URL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config) => {
        // Add auth token if available
        // const token = getStoredToken();
        // if (token) {
        //   config.headers.Authorization = `Bearer ${token}`;
        // }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          console.log('Unauthorized - redirect to login');
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Retry logic wrapper
   * @param fn - Async function to retry
   * @param maxAttempts - Maximum retry attempts (default 2)
   * @returns Promise result
   */
  private async retryRequest<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;
        
        // Don't retry on 4xx errors (client errors)
        if (error.response && error.response.status >= 400 && error.response.status < 500) {
          throw error;
        }
        
        // Don't retry if aborted
        if (axios.isCancel(error)) {
          throw error;
        }
        
        // Wait before retry (exponential backoff)
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Create or get AbortController for request
   * @param key - Unique key for request
   * @returns AbortController
   */
  private getAbortController(key: string): AbortController {
    // Cancel previous request if exists
    if (this.abortControllers.has(key)) {
      this.abortControllers.get(key)?.abort();
    }
    
    const controller = new AbortController();
    this.abortControllers.set(key, controller);
    return controller;
  }

  /**
   * Clean up AbortController
   * @param key - Unique key for request
   */
  private cleanupAbortController(key: string) {
    this.abortControllers.delete(key);
  }

  // Health Check
  async checkHealth() {
    return this.retryRequest(async () => {
      const response = await this.axiosInstance.get('/health');
      return response.data;
    });
  }

  // Get LTP for a symbol with cancellation support
  async getLTP(symbol: string) {
    const key = `ltp-${symbol}`;
    const controller = this.getAbortController(key);
    
    try {
      return await this.retryRequest(async () => {
        const response = await this.axiosInstance.get(`/api/ltp`, {
          params: { symbol },
          signal: controller.signal,
        });
        return response.data;
      });
    } finally {
      this.cleanupAbortController(key);
    }
  }

  // Get multiple LTPs with parallel execution
  async getMultipleLTP(symbols: string[]) {
    const promises = symbols.map(symbol => 
      this.getLTP(symbol).catch(err => {
        console.error(`Failed to fetch ${symbol}:`, err.message);
        return null; // Return null for failed requests
      })
    );
    const results = await Promise.all(promises);
    return results.filter(Boolean); // Remove null values
  }

  // Get Option Chain
  async getOptionChain(symbol: string) {
    const key = `option-chain-${symbol}`;
    const controller = this.getAbortController(key);
    
    try {
      return await this.retryRequest(async () => {
        const response = await this.axiosInstance.get(`/api/option-chain`, {
          params: { symbol },
          signal: controller.signal,
        });
        return response.data;
      });
    } finally {
      this.cleanupAbortController(key);
    }
  }

  // Get Signal (Simple Mode)
  async getSignal(symbol?: string) {
    try {
      const response = await this.axiosInstance.post(`/api/signal`, 
        { symbol },
        { timeout: 10000 }
      );
      return response.data;
    } catch (error: any) {
      return null;
    }
  }

  // Get Signal Intelligence (Full Candle-Based Analysis)
  async getSignalIntel(symbol: string, timeframe: string = '5m') {
    try {
      const response = await this.axiosInstance.post(`/api/signal/intel`, 
        { symbol, timeframe },
        { timeout: 8000 }
      );
      
      if (response.data && response.data.status === true) {
        return response.data;
      }
      
      return response.data;
      
    } catch (error: any) {
      
      return {
        status: false,
        signal: 'WAIT',
        confidence: 'NONE',
        reason: error?.message || 'Intelligence engine unavailable',
        mode: 'INTELLIGENCE',
        _error: true,
      };
    }
  }

  // Get Multiple Signals (Intelligence Mode)
  async getMultipleSignalsIntel(symbols: string[], timeframe: string = '5m') {
    const promises = symbols.map(symbol => 
      this.getSignalIntel(symbol, timeframe).catch(err => {
        console.error(`[API] Failed to fetch signal for ${symbol}:`, err?.message);
        return null;
      })
    );
    const results = await Promise.all(promises);
    return results.filter(Boolean);
  }

  // Check Signal Intel Health
  async checkSignalIntelHealth() {
    try {
      const response = await this.axiosInstance.get('/api/signal/intel/health');
      return response.data;
    } catch (error) {
      return null;
    }
  }

  // Get Scanner Results
  async getScannerResults() {
    const key = 'scanner';
    const controller = this.getAbortController(key);
    
    try {
      return await this.retryRequest(async () => {
        const response = await this.axiosInstance.get(`/api/scanner`, {
          signal: controller.signal,
        });
        return response.data;
      });
    } finally {
      this.cleanupAbortController(key);
    }
  }

  // Get Status
  async getStatus() {
    return this.retryRequest(async () => {
      const response = await this.axiosInstance.get(`/api/status`);
      return response.data;
    });
  }

  // Cancel all pending requests
  cancelAll() {
    this.abortControllers.forEach(controller => controller.abort());
    this.abortControllers.clear();
  }

  // Generic POST method for new endpoints
  async post(endpoint: string, data: any) {
    try {
      const response = await this.axiosInstance.post(`/api${endpoint}`, data, {
        timeout: 10000,
      });
      return response.data;
    } catch (error: any) {
      return { status: false, error: error?.message };
    }
  }

  // Search API
  async search(query: string) {
    try {
      const response = await this.axiosInstance.get('/api/search', {
        params: { q: query },
        timeout: 5000,
      });
      return response.data;
    } catch (error: any) {
      return { status: false, results: [], error: error?.message };
    }
  }

  // Option Signal (Strike Intelligence)
  async getOptionSignal(symbol: string, strike: number, optionType: string) {
    try {
      const response = await this.axiosInstance.post('/api/option-signal', {
        symbol,
        strike,
        optionType,
      }, { timeout: 10000 });
      return response.data;
    } catch (error: any) {
      return { status: false, error: error?.message };
    }
  }

  // Exit Engine
  async getExitAdvice(params: {
    symbol: string;
    entryPrice: number;
    currentPrice: number;
    sl: number;
    target: number;
    quantity: number;
    entryTime?: string;
    optionType?: string;
    expiry?: string;
  }) {
    try {
      const response = await this.axiosInstance.post('/api/exit-engine', params, {
        timeout: 5000,
      });
      return response.data;
    } catch (error: any) {
      return { status: false, error: error?.message };
    }
  }

  // Strike Explosion
  async getStrikeExplosion(params: {
    symbol: string;
    strike: number;
    optionType: string;
    ltp: number;
    oi?: number;
    oiChange?: number;
    volume?: number;
    spot?: number;
    atmStrike?: number;
    expiry?: string;
  }) {
    try {
      const response = await this.axiosInstance.post('/api/strike/explosion', params, {
        timeout: 5000,
      });
      return response.data;
    } catch (error: any) {
      return { status: false, error: error?.message };
    }
  }
}

export const apiService = new ApiService();
export default apiService;
