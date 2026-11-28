export type Species = 'sapi' | 'kambing';
export type Sex = 'jantan' | 'betina';
export type Status = 'sehat' | 'bunting' | 'sakit' | 'siap-jual';

export interface Paddock {
  id: string;
  name: string;
  position: [number, number]; // x,z centre in metres
  size: [number, number]; // width, depth in metres
}

export interface Animal {
  id: string;
  tag: string;
  species: Species;
  breed: string;
  sex: Sex;
  birthDate: string;
  actualWeight?: number; // kg, from livestock scale
  status: Status;
  paddockId: string;
  motherTag?: string;
}

// Paddocks are sized in real metres (1 unit = 1 m).
export const PADDOCKS: Paddock[] = [
  { id: 'a', name: 'Kandang A - Sapi Dewasa', position: [-5, -5], size: [12, 11] },
  { id: 'b', name: 'Kandang B - Sapi Muda', position: [8, -5], size: [11, 11] },
  { id: 'c', name: 'Kandang C - Kambing', position: [1.5, 9], size: [13, 8] },
];

export const ANIMALS: Animal[] = [
  { id: 's1', tag: 'SP-001', species: 'sapi', breed: 'Limousin', sex: 'jantan', birthDate: '2023-02-10', actualWeight: 512, status: 'siap-jual', paddockId: 'a', motherTag: 'SP-099' },
  { id: 's2', tag: 'SP-002', species: 'sapi', breed: 'Simental', sex: 'betina', birthDate: '2023-06-01', actualWeight: 430, status: 'bunting', paddockId: 'a' },
  { id: 's3', tag: 'SP-003', species: 'sapi', breed: 'PO', sex: 'betina', birthDate: '2024-08-15', actualWeight: 288, status: 'sehat', paddockId: 'a' },
  { id: 's4', tag: 'SP-004', species: 'sapi', breed: 'Limousin', sex: 'jantan', birthDate: '2025-03-20', actualWeight: 168, status: 'sehat', paddockId: 'b' },
  { id: 's5', tag: 'SP-005', species: 'sapi', breed: 'PO', sex: 'betina', birthDate: '2025-07-02', status: 'sehat', paddockId: 'b' },
  { id: 's6', tag: 'SP-006', species: 'sapi', breed: 'Simental', sex: 'jantan', birthDate: '2026-01-18', status: 'sehat', paddockId: 'b' },
  { id: 'k1', tag: 'KB-001', species: 'kambing', breed: 'Etawa', sex: 'jantan', birthDate: '2024-11-05', actualWeight: 48, status: 'siap-jual', paddockId: 'c' },
  { id: 'k2', tag: 'KB-002', species: 'kambing', breed: 'Boer', sex: 'betina', birthDate: '2025-02-14', actualWeight: 36, status: 'bunting', paddockId: 'c' },
  { id: 'k3', tag: 'KB-003', species: 'kambing', breed: 'Kacang', sex: 'betina', birthDate: '2025-09-01', status: 'sehat', paddockId: 'c' },
  { id: 'k4', tag: 'KB-004', species: 'kambing', breed: 'Etawa', sex: 'betina', birthDate: '2026-03-11', status: 'sehat', paddockId: 'c' },
  { id: 'k5', tag: 'KB-005', species: 'kambing', breed: 'Boer', sex: 'jantan', birthDate: '2026-08-02', status: 'sehat', paddockId: 'c' },
];

export const STATUS_LABEL: Record<Status, string> = {
  sehat: 'Sehat',
  bunting: 'Bunting',
  sakit: 'Sakit',
  'siap-jual': 'Siap jual',
};
