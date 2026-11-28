export interface SpeciesProfile {
  key: 'sapi' | 'kambing';
  label: string;
  latin: string;
  birthWeight: number; // kg at birth
  matureWeight: number; // kg at maturity
  birthLength: number; // body length (m) at birth
  adultLength: number; // body length (m) at maturity, withers-to-tail
  growthRate: number; // k in logistic curve, per month
  gestationDays: number;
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
  const t = Math.max(0, months);
  const { matureWeight: wm, birthWeight: wb, growthRate: k } = species;
  return wm / (1 + (wm / wb - 1) * Math.exp(-k * t));
}

/**
 * Body length in metres at a given age.
 * Scales linearly with the fraction of weight already gained, which matches
 * how skeletal length grows much flatter than weight.
 */
export function predictedLength(species: SpeciesProfile, months: number): number {
  const w = predictedWeight(species, months);
  const gained = (w - species.birthWeight) / (species.matureWeight - species.birthWeight);
  return species.birthLength + (species.adultLength - species.birthLength) * gained;
}

export function monthsBetween(birthDate: string, at: Date): number {
  const birth = new Date(birthDate).getTime();
  const diffMs = at.getTime() - birth;
  return Math.max(0, diffMs / (1000 * 60 * 60 * 24 * 30.4375));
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

export interface GrowthPoint {
  month: number;
  weight: number;
  length: number;
}

export function growthCurve(species: SpeciesProfile, maxMonths = 48, step = 3): GrowthPoint[] {
  const out: GrowthPoint[] = [];
  for (let m = 0; m <= maxMonths; m += step) {
    out.push({ month: m, weight: predictedWeight(species, m), length: predictedLength(species, m) });
  }
  return out;
}
