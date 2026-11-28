export type Species = 'sapi' | 'kambing';
export type Sex = 'jantan' | 'betina';
export type Status = 'sehat' | 'bunting' | 'sakit' | 'siap-jual';

/** Shape returned by the D1 API (snake_case columns). */
export interface Animal {
  id: string;
  tag: string;
  species: Species;
  breed: string;
  sex: Sex;
  birth_date: string;
  status: Status;
  paddock_id: string | null;
  actual_weight: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Paddock {
  id: string;
  code: string;
  name: string;
  species: Species;
  x: number;
  z: number;
  width: number;
  depth: number;
  created_at: string;
}

export interface HealthRecord {
  id: string;
  animal_id: string;
  recorded_at: string;
  weight: number | null;
  condition: string;
  notes: string | null;
  created_at: string;
}

export const STATUS_LABEL: Record<Status, string> = {
  sehat: 'Sehat',
  bunting: 'Bunting',
  sakit: 'Sakit',
  'siap-jual': 'Siap jual',
};

export const STATUS_COLOR: Record<Status, string> = {
  sehat: '#4ade80',
  bunting: '#facc15',
  sakit: '#f87171',
  'siap-jual': '#60a5fa',
};
