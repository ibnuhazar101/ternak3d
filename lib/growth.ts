import type { Species, Status } from './types';

export interface SpeciesProfile {
  key: Species;
  label: string;
  latin: string;
  birthWeight: number;
  matureWeight: number;
  birthLength: number;
  adultLength: number;
  growthRate: number;
  gestationDays: number;
  modelUrl: string;
  accent: string;
}

export const SPECIES: Record<Species, SpeciesProfile> = {
  sapi: {
    key: 'sapi',
    label: 'Sapi',
    latin: 'Bos taurus',
    birthWeight: 30,
    matureWeight: 550,
    birthLength: 0.75,
    adultLength: 2.45,
    growthRate: 0.14,
    gestationDays: 283,
    modelUrl: '/models/cow.glb',
    accent: '#b98a52',
  },
  kambing: {
    key: 'kambing',
    label: 'Kambing',
    latin: 'Capra hircus',
    birthWeight: 2.5,
    matureWeight: 45,
    birthLength: 0.38,
    adultLength: 1.1,
    growthRate: 0.11,
    gestationDays: 150,
    modelUrl: '/models/sheep.glb',
    accent: '#cbd5c0',
  },
};

/** Logistic growth: w(t) = Wm / (1 + (Wm/Wb - 1) * e^(-k t)) */
export function predictedWeight(species: SpeciesProfile, months: number): number {
  const wm = species.matureWeight;
  const wb = species.birthWeight;
  const x = (wm / wb - 1) * Math.exp(-species.growthRate * months);
  return wm / (1 + x);
}

export function predictedLength(species: SpeciesProfile, months: number): number {
  return species.birthLength * (predictedWeight(species, months) / species.birthWeight) ** (1 / 3);
}

/** Whole months between two ISO dates. */
export function monthsBetween(from: string, to: Date): number {
  const a = new Date(from);
  let months = (to.getFullYear() - a.getFullYear()) * 12 + (to.getMonth() - a.getMonth());
  if (to.getDate() < a.getDate()) months -= 1;
  return Math.max(0, months);
}

export function formatAge(months: number): string {
  if (months < 1) {
    const days = Math.round(months * 30.4);
    return days + ' hari';
  }
  const y = Math.floor(months / 12);
  const m = Math.round(months % 12);
  if (y === 0) return m + ' bln';
  return m === 0 ? y + ' thn' : y + ' thn ' + m + ' bln';
}

export type { Status };
