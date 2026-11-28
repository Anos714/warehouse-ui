export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export interface User {
  id: number;
  username: string;
  email: string;
  role: Role;
  is_active: boolean;
  date_joined?: string;
  last_login?: string | null;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  loaded_at: string;
  loaded_by_username: string | null;
  location_code: string | null;
}

export type LocationStatus = 'TRANSFER_POINT' | 'FREE' | 'OCCUPIED';

export interface WarehouseLocation {
  id: number;
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  status: LocationStatus;
  pallet: Pallet | null;
}

export interface WarehouseSummary {
  total_storage: number;
  occupied_count: number;
  free_count: number;
  occupancy_rate?: number;
}

export interface Shuttle {
  id: number;
  identifier: string;
  status: string;
  battery_percentage: number;
  updated_at: string;
}

export interface DailyOccupancySnapshot {
  date: string;
  occupied_count: number;
  free_count: number;
  notes: string;
}

export interface MovementLog {
  id: number;
  action: 'LOAD' | 'UNLOAD';
  location_code: string;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  performed_by_username: string | null;
  created_at: string;
}

export interface AuditorDashboardData {
  summary: WarehouseSummary;
  history_7_days: DailyOccupancySnapshot[];
  pallets: Pallet[];
  recent_movements: MovementLog[];
}
