'use client';

import type { Animal } from '@/lib/data';
import { STATUS_LABEL } from '@/lib/data';
import { SPECIES, formatAge, growthCurve, monthsBetween, predictedLength, predictedWeight } from '@/lib/growth';

const STATUS_COLOR: Record<string, string> = {
  sehat: '#4ade80',
  bunting: '#facc15',
  sakit: '#f87171',
  'siap-jual': '#60a5fa',
};

function GrowthChart({ months, species }: { months: number; species: keyof typeof SPECIES }) {
  const profile = SPECIES[species];
  const pts = growthCurve(profile, 48, 3);
  const maxW = Math.max(...pts.map((p) => p.weight));
  const w = 250;
  const h = 70;
  const path = pts
    .map((p, i) => {
      const x = (p.month / 48) * w;
      const y = h - (p.weight / maxW) * h;
      return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
    })
    .join(' ');
  const clamped = Math.min(months, 48);
  const cx = (clamped / 48) * w;
  const cy = h - (predictedWeight(profile, clamped) / maxW) * h;
  return (
    <svg width="100%" viewBox={'0 0 ' + w + ' ' + (h + 6)} style={{ display: 'block' }}>
      <line x1={0} y1={h} x2={w} y2={h} stroke="#28402a" strokeWidth={1} />
      <path d={path} fill="none" stroke="#7dd3a0" strokeWidth={2} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={4} fill="#e7f5e9" stroke="#4ade80" strokeWidth={2} />
    </svg>
  );
}

interface Props {
  animal: Animal | null;
  now: Date;
  onClose: () => void;
}

export default function AnimalPanel({ animal, now, onClose }: Props) {
  if (!animal) {
    return (
      <div style={styles.empty}>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: '#9fbfa6' }}>
          Klik salah satu hewan di kandang untuk melihat detail, umur, dan proyeksi bobotnya.
        </p>
      </div>
    );
  }

  const profile = SPECIES[animal.species];
  const months = monthsBetween(animal.birthDate, now);
  const predicted = predictedWeight(profile, months);
  const shown = animal.actualWeight ?? predicted;
  const bodyLength = predictedLength(profile, months);
  const adultPct = Math.min(100, (shown / profile.matureWeight) * 100);

  return (
    <div style={styles.panel}>
      <button onClick={onClose} style={styles.close} aria-label="Tutup">
        x
      </button>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 20, letterSpacing: 0.2 }}>{animal.tag}</h2>
        <span
          style={{
            ...styles.pill,
            background: (STATUS_COLOR[animal.status] || '#888') + '22',
            color: STATUS_COLOR[animal.status] || '#888',
            border: '1px solid ' + (STATUS_COLOR[animal.status] || '#888') + '55',
          }}
        >
          {STATUS_LABEL[animal.status]}
        </span>
      </div>
      <p style={{ margin: '4px 0 14px', fontSize: 13, color: '#9fbfa6' }}>
        {profile.label} - {animal.breed} - {animal.sex}
      </p>

      <div style={styles.grid}>
        <Stat label="Umur" value={formatAge(months)} />
        <Stat label="Lahir" value={new Date(animal.birthDate).toLocaleDateString('id-ID')} />
        <Stat
          label={animal.actualWeight ? 'Bobot timbang' : 'Bobot estimasi'}
          value={Math.round(shown) + ' kg'}
        />
        <Stat label="Panjang badan" value={bodyLength.toFixed(2) + ' m'} />
      </div>

      <div style={{ marginTop: 14 }}>
        <div style={styles.labelRow}>
          <span>{'Pertumbuhan (prediksi 48 bln)'}</span>
          <span>{Math.round(adultPct) + '% dewasa'}</span>
        </div>
        <div style={styles.barTrack}>
          <div style={{ ...styles.barFill, width: adultPct + '%' }} />
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <GrowthChart months={months} species={animal.species} />
      </div>

      <div style={{ ...styles.grid, marginTop: 16 }}>
        <Stat label="+3 bulan" value={Math.round(predictedWeight(profile, months + 3)) + ' kg'} />
        <Stat label="+6 bulan" value={Math.round(predictedWeight(profile, months + 6)) + ' kg'} />
        <Stat label="Dewasa" value={Math.round(profile.matureWeight) + ' kg / ' + profile.adultLength + ' m'} />
        <Stat label="Masa bunting" value={profile.gestationDays + ' hari'} />
      </div>

      <p style={{ margin: '16px 0 0', fontSize: 11, color: '#6f8f78', lineHeight: 1.5 }}>
        Ukuran 3D memakai skala meter sungguhan: sapi dewasa ~2,45 m, kambing dewasa ~1,1 m. Grafik di atas adalah bobot.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: 0.8, color: '#7f9f88' }}>
        {label}
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>{value}</div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    position: 'relative',
    background: '#101a12',
    border: '1px solid #23392a',
    borderRadius: 14,
    padding: 18,
  },
  empty: {
    background: '#101a12',
    border: '1px dashed #23392a',
    borderRadius: 14,
    padding: 18,
  },
  close: {
    position: 'absolute',
    top: 10,
    right: 10,
    background: 'transparent',
    border: '1px solid #2c4534',
    color: '#9fbfa6',
    borderRadius: 8,
    width: 26,
    height: 26,
    cursor: 'pointer',
  },
  pill: { fontSize: 11, padding: '2px 8px', borderRadius: 999 },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
  labelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 11.5,
    color: '#9fbfa6',
    marginBottom: 6,
  },
  barTrack: { height: 7, background: '#1c2d21', borderRadius: 99, overflow: 'hidden' },
  barFill: {
    height: '100%',
    background: 'linear-gradient(90deg,#4ade80,#7dd3a0)',
    borderRadius: 99,
  },
};
