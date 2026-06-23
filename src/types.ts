export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: string;
}

export type CalcMode = 'standard' | 'matrix' | 'statistics' | 'graphing' | 'converter';

export type AngleMode = 'DEG' | 'RAD';

export type ActiveSkin = 'dark-casio' | 'classic-silver' | 'cyberpunk' | 'aurora-glass';

export type UnitType = 'length' | 'weight' | 'temperature' | 'currency' | 'area' | 'volume' | 'speed' | 'time';

export interface Unit {
  value: string;
  label: string;
  factor: number; // multiplier relative to base unit
  offset?: number; // for temperature offsets
}

export type Matrix = number[][];
