// ==========================================
// EXIT ENGINE TYPES
// Exit signal status and position tracking
// ==========================================

// Exit status enum
export type ExitStatus = 'SAFE' | 'TRAIL' | 'EXIT_NOW' | 'SL_HIT' | 'TARGET_HIT';

// Position status
export interface PositionStatus {
  id: string;
  symbol: string;
  instrumentType: 'STOCK' | 'OPTION';
  strike?: number;
  optionType?: 'CE' | 'PE';
  entryPrice: number;
  currentLTP: number;
  quantity: number;
  stopLoss: number;
  target1: number;
  target2: number;
  trailingSL?: number;
  rrRatio: number;
  pnl: number;
  pnlPercent: number;
  exitStatus: ExitStatus;
  statusMessage: string;
  lastUpdated: string;
}

// Discipline alert types
export type DisciplineAlertType = 
  | 'SL_IGNORED' 
  | 'PROFIT_NOT_BOOKED' 
  | 'OVERTRADING' 
  | 'POSITION_SIZE_HIGH';

export interface DisciplineAlert {
  type: DisciplineAlertType;
  message: string;
  severity: 'WARNING' | 'CRITICAL';
  timestamp: string;
}

// Exit engine response
export interface ExitEngineResponse {
  status: boolean;
  positions: PositionStatus[];
  alerts: DisciplineAlert[];
  lastUpdated: string;
}
