'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { ANIMALS, STATUS_LABEL } from '@/lib/data';
import { SPECIES, formatAge, monthsBetween, predictedWeight } from '@/lib/growth';
import AnimalPanel from './AnimalPanel';

const FarmScene = dynamic(() => import('./FarmScene'), {
  ssr: false,
  loading: () => (
    <div style={styles.loading}>
      <div style={styles.spinner} />
      <p style={{ marginTop: 12, color: '#9fbfa6', fontSize: 13 }}>Memuat kandang 3D...</p>
    </div>
  ),
});

const STATUS_COLOR: Record<string, string> = {
  sehat: '#4ade80',
  bunting: '#facc15',
  sakit: '#f87171',
  'siap-jual': '#60a5fa',
};

export default function FarmDashboard() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [monthsAhead, setMonthsAhead] = useState(0);

  const now = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthsAhead);
    return d;
  }, [monthsAhead]);

  const selected = ANIMALS.find((a) => a.id === selectedId) ?? null;

  const stats = useMemo(() => {
    const sapi = ANIMALS.filter((a) => a.species === 'sapi').length;
    const kambing = ANIMALS.filter((a) => a.species === 'kambing').length;
    const totalWeight = ANIMALS.reduce((sum, a) => {
      const m = monthsBetween(a.birthDate, now);
      return sum + (a.actualWeight ?? predictedWeight(SPECIES[a.species], m));
    }, 0);
    const alerts = ANIMALS.filter((a) => a.status === 'sakit').length;
    return { sapi, kambing, totalWeight: Math.round(totalWeight), alerts };
  }, [now]);

  return (
    <div style={styles.shell}>
      <header style={styles.header}>
        <div>
          <h1 style={{ margin: 0, fontSize: 17, letterSpacing: 0.3 }}>Ternak3D</h1>
          <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#7f9f88' }}>
            Kandang digital - sapi & kambing
          </p>
        </div>
        <div style={styles.headerStats}>
          <Chip label="Sapi" value={String(stats.sapi)} color="#b98a52" />
          <Chip label="Kambing" value={String(stats.kambing)} color="#cbd5c0" />
          <Chip label="Total bobot" value={stats.totalWeight + ' kg'} color="#7dd3a0" />
          {stats.alerts > 0 && <Chip label="Perlu perhatian" value={String(stats.alerts)} color="#f87171" />}
        </div>
      </header>

      <div style={styles.body}>
        <div style={styles.sceneWrap}>
          <FarmScene selectedId={selectedId} onSelect={setSelectedId} now={now} />

          <div style={styles.timeBar}>
            <div style={{ fontSize: 11, color: '#9fbfa6', marginBottom: 4 }}>
              Simulasi waktu: <strong style={{ color: '#e7f5e9' }}>
                {monthsAhead === 0 ? 'Hari ini' : '+' + monthsAhead + ' bulan'}
              </strong>{' '}
              <span style={{ color: '#6f8f78' }}>({now.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })})</span>
            </div>
            <input
              type="range"
              min={0}
              max={36}
              step={1}
              value={monthsAhead}
              onChange={(e) => setMonthsAhead(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#4ade80' }}
            />
            <div style={{ fontSize: 10.5, color: '#6f8f78' }}>
              Geser untuk melihat hewan bertambah besar seiring umur
            </div>
          </div>
        </div>

        <aside style={styles.sidebar}>
          <AnimalPanel animal={selected} now={now} onClose={() => setSelectedId(null)} />

          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={styles.sideHeading}>Daftar ternak</div>
            <div style={{ maxHeight: 260, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {ANIMALS.map((a) => {
                const m = monthsBetween(a.birthDate, now);
                const active = a.id === selectedId;
                return (
                  <button
                    key={a.id}
                    onClick={() => setSelectedId(a.id)}
                    style={{
                      ...styles.row,
                      background: active ? '#1a2f20' : '#0e1710',
                      borderColor: active ? '#3f6b4a' : '#1e2f23',
                    }}
                  >
                    <span style={styles.rowTag}>{a.tag}</span>
                    <span style={{ fontSize: 11, color: '#9fbfa6' }}>{a.breed}</span>
                    <span style={{ fontSize: 11, color: '#cfe3d3' }}>{formatAge(m)}</span>
                    <span
                      style={{
                        fontSize: 10,
                        color: STATUS_COLOR[a.status],
                        marginLeft: 'auto',
                      }}
                    >
                      {STATUS_LABEL[a.status]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p style={{ fontSize: 10, color: '#5d7a66', marginTop: 14, lineHeight: 1.6 }}>
            Model 3D: Quaternius Farm Animal Pack (CC0 1.0). Data contoh - sambungkan ke database untuk produksi.
          </p>
        </aside>
      </div>
    </div>
  );
}

function Chip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={styles.chip}>
      <span style={{ fontSize: 10, color: '#7f9f88', textTransform: 'uppercase', letterSpacing: 0.7 }}>
        {label}
      </span>
      <span style={{ fontSize: 13, fontWeight: 700, color }}>{value}</span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  shell: { height: '100vh', display: 'flex', flexDirection: 'column', background: '#0b130d' },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 16px',
    borderBottom: '1px solid #1b2a20',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerStats: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  chip: {
    display: 'flex',
    flexDirection: 'column',
    gap: 1,
    background: '#101a12',
    border: '1px solid #1e2f23',
    borderRadius: 9,
    padding: '5px 10px',
    minWidth: 76,
  },
  body: { flex: 1, display: 'flex', minHeight: 0 },
  sceneWrap: { flex: 1, position: 'relative', minWidth: 0 },
  sidebar: {
    width: 330,
    flexShrink: 0,
    borderLeft: '1px solid #1b2a20',
    padding: 14,
    overflowY: 'auto',
    background: '#0c150f',
  },
  timeBar: {
    position: 'absolute',
    left: 16,
    bottom: 16,
    right: 16,
    maxWidth: 380,
    background: 'rgba(10,18,12,.85)',
    backdropFilter: 'blur(8px)',
    border: '1px solid #22372a',
    borderRadius: 12,
    padding: '10px 14px',
  },
  sideHeading: {
    fontSize: 10.5,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    color: '#7f9f88',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    border: '1px solid #1e2f23',
    borderRadius: 8,
    padding: '6px 9px',
    cursor: 'pointer',
    color: '#e7f5e9',
    fontFamily: 'inherit',
    textAlign: 'left',
  },
  rowTag: { fontSize: 11.5, fontWeight: 700, minWidth: 48 },
  loading: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0b130d',
  },
  spinner: {
    width: 26,
    height: 26,
    border: '3px solid #1e2f23',
    borderTopColor: '#4ade80',
    borderRadius: '50%',
    animation: 'spin 0.9s linear infinite',
  },
};
