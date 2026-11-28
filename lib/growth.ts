export interface SpeciesProfile {
  key: 'sapi' | 'kambing';
  label: string;
  latin: string;
  birthWeight: number;
  matureWeight: number;
  growthRate: number; // k in logistic curve, per month
  gestationDays: number;
  modelRefWeight: number; // weight at which model renders at scale 1
  modelUrl: string;
  accent: string;
}

export const SPECIES: Record<'sapi' | 'kambing', SpeciesProfile> = {
  sapi: {
    key: 'sapi',
    label: 'Sapi',
    latin: 'Bos taurus',
    birthWeight: 30,
    matureWeight: 550,
    growthRate: 0.14,
    gestationDays: 283,
    modelRefWeight: 350,
    modelUrl: '/models/cow.glb',
    accent: '#b98a52',
  },
  kambing: {
    key: 'kambing',
    label: 'Kambing',
    latin: 'Capra hircus',
    birthWeight: 2.5,
    matureWeight: 45,
    growthRate: 0.11,
    gestationDays: 150,
    modelRefWeight: 25,
    modelUrl: '/models/sheep.glb',
    accent: '#cbd5c0',
  },
};

/** Logistic growth: w(t) = Wm / (1 + (Wm/Wb - 1) * e^(-k t)) */
export function predictedWeight(species: SpeciesProfile, months: number): number {
  const t = Math.max(0, months);
  const { matureWeight: wm, birthWeight: wb, growthRate: k } = species;
  return wm / (1 + (wm / wb - 1) * Math.exp(-k * t));
}

/**
 * Visual scale relative to a reference-weight model.
 * Uses a cube-root-ish damping so a newborn is small but still visible.
 */
export function visualScale(species: SpeciesProfile, months: number): number {
  const w = predictedWeight(species, months);
  const ratio = w / species.modelRefWeight;
  const scale = Math.pow(ratio, 0.85);
  return Math.min(Math.max(scale, 0.22), 1.45);
}

export interface GrowthPoint {
  month: number;
  weight: number;
  scale: number;
}

export function growthCurve(species: SpeciesProfile, maxMonths = 48, step = 3): GrowthPoint[] {
  const out: GrowthPoint[] = [];
  for (let m = 0; m <= maxMonths; m += step) {
    out.push({ month: m, weight: predictedWeight(species, m), scale: visualScale(species, m) });
  }
  return out;
}

export function monthsBetween(birthDate: string, at: Date): number {
  const birth = new Date(birthDate).getTime();
  const diffMs = at.getTime() - birth;
  return Math.max(0, diffMs / (1000 * 60 * 60 * 24 * 30.4375));
}

export function formatAge(months: number): string {
  if (months < 1) {
    const days = Math.round(months * 30.4);
    return `${days} hari`;
  }
  const y = Math.floor(months / 12);
  const m = Math.round(months % 12);
  if (y === 0) return `${m} bln`;
  return m === 0 ? `${y} thn` : `${y} thn ${m} bln`;
}
