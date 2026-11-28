'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { Animal, HealthRecord } from '@/lib/types';
import { STATUS_COLOR, STATUS_LABEL } from '@/lib/types';
import { SPECIES, formatAge, monthsBetween, predictedWeight } from '@/lib/growth';
import AnimalForm from './AnimalForm';
import type { Paddock } from '@/lib/types';

interface Props {
  animal: Animal | null;
  paddocks: Paddock[];
  now: Date;
  onClose: () => void;
  onChanged: () => void;
}

export default function AnimalPanel({ animal, paddocks, now, onClose, onChanged }: Props) {
  const [editing, setEditing] = useState(false);
  const [health, setHealth] = useState<HealthRecord[]>([]);
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [condition, setCondition] = useState('');
  const [hWeight, setHWeight] = useState('');
  const [hDate, setHDate] = useState(new Date().toISOString().slice(0, 10));
  const [hNotes, setHNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadHealth = useCallback(async (id: string) => {
    try {
      const { health } = await api.health(id);
      setHealth(health);
    } catch {
      setHealth([]);
    }
  }, []);

  useEffect(() => {
    setEditing(false);
    setShowHealthForm(false);
    setError('');
    if (animal) void loadHealth(animal.id);
    else setHealth([]);
  }, [animal?.id, loadHealth]);

  if (editing) {
    return (
      <AnimalForm
        animal={animal}
        paddocks={paddocks}
        onSaved={() => {
          setEditing(false);
          onChanged();
        }}
        onCancel={() => setEditing(false)}
        onDeleted={() => {
          setEditing(false);
          onClose();
          onChanged();
        }}
      />
    );
  }

  if (!animal) {
    return (
      <div style={{ color: '#7f9f88', fontSize: 12.5, lineHeight: 1.6 }}>
        Klik salah satu ternak di kandang 3D, atau tekan tombol tambah untuk membuat data baru.
        <button
          onClick={() => setEditing(true)}
          style={{ display: 'block', marginTop: 12, width: '100%', background: '#4ade80', color: '#06210f', border: 'none', borderRadius: 8, padding: '11px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', minHeight: 42 }}
        >
          + Tambah ternak
        </button>
      </div>
    );
  }

  const species = SPECIES[animal.species];
  const months = monthsBetween(animal.birth_date, now);
  const predicted = predictedWeight(species, months);

  const addHealth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.createHealth({
        animalId: animal.id,
        recordedAt: hDate,
        weight: hWeight.trim() === '' ? null : Number(hWeight),
        condition,
        notes: hNotes || undefined,
      });
      setCondition('');
      setHWeight('');
      setHNotes('');
      setShowHealthForm(false);
      await loadHealth(animal.id);
      onChanged();
    } catch (err: any) {
      setError(err?.message ?? 'Gagal menyimpan catatan');
    } finally {
      setBusy(false);
    }
  };

  const delHealth = async (id: string) => {
    try {
      await api.deleteHealth(id);
      await loadHealth(animal.id);
    } catch (err: any) {
      setError(err?.message ?? 'Gagal menghapus catatan');
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#0e1710', border: '1px solid #22372a', borderRadius: 8,
    padding: '8px 10px', color: '#e7f5e9', fontSize: 12.5, minHeight: 38, outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#e7f5e9', letterSpacing: 0.2 }}>{animal.tag}</div>
          <div style={{ fontSize: 12, color: '#9fbfa6', marginTop: 2 }}>
            {species.label} - {animal.breed} - {animal.sex === 'jantan' ? 'Jantan' : 'Betina'}
          </div>
        </div>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: STATUS_COLOR[animal.status], border: `1px solid ${STATUS_COLOR[animal.status]}44`, background: `${STATUS_COLOR[animal.status]}14`, borderRadius: 999, padding: '3px 9px', whiteSpace: 'nowrap' }}>
          {STATUS_LABEL[animal.status]}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <Stat label="Umur" value={formatAge(months)} />
        <Stat label="Bobot ukur" value={animal.actual_weight != null ? `${animal.actual_weight} kg` : '-'} />
        <Stat label="Bobot prediksi" value={`${Math.round(predicted)} kg`} />
        <Stat label="Lahir" value={new Date(animal.birth_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} />
      </div>

      {animal.notes && (
        <div style={{ background: '#101a12', border: '1px solid #1e2f23', borderRadius: 8, padding: '9px 11px', fontSize: 12, color: '#cfe3d3', lineHeight: 1.55 }}>
          {animal.notes}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => setEditing(true)}
          style={{ flex: 1, background: '#16261b', color: '#e7f5e9', border: '1px solid #2c4534', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, cursor: 'pointer', minHeight: 40 }}
        >
          Edit data
        </button>
        <button
          onClick={() => setShowHealthForm((v) => !v)}
          style={{ flex: 1, background: '#16261b', color: '#e7f5e9', border: '1px solid #2c4534', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, cursor: 'pointer', minHeight: 40 }}
        >
          + Catatan
        </button>
      </div>

      {showHealthForm && (
        <form onSubmit={addHealth} style={{ display: 'flex', flexDirection: 'column', gap: 7, background: '#101a12', border: '1px solid #1e2f23', borderRadius: 9, padding: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <input type="date" value={hDate} onChange={(e) => setHDate(e.target.value)} required style={inputStyle} />
            <input type="number" step="0.1" min="0" placeholder="Bobot kg" value={hWeight} onChange={(e) => setHWeight(e.target.value)} style={inputStyle} />
          </div>
          <input placeholder="Kondisi (mis. vaksin PMK)" value={condition} onChange={(e) => setCondition(e.target.value)} required style={inputStyle} />
          <input placeholder="Catatan (opsional)" value={hNotes} onChange={(e) => setHNotes(e.target.value)} style={inputStyle} />
          <button type="submit" disabled={busy} style={{ background: busy ? '#2c4534' : '#4ade80', color: '#06210f', border: 'none', borderRadius: 8, padding: '9px 12px', fontSize: 12.5, fontWeight: 700, cursor: busy ? 'default' : 'pointer', minHeight: 40 }}>
            {busy ? 'Menyimpan...' : 'Simpan catatan'}
          </button>
        </form>
      )}

      {error && <div style={{ color: '#fca5a5', fontSize: 12 }}>{error}</div>}

      <div>
        <div style={{ fontSize: 10.5, textTransform: 'uppercase', letterSpacing: 0.9, color: '#7f9f88', marginBottom: 6 }}>
          Riwayat kesehatan ({health.length})
        </div>
        {health.length === 0 ? (
          <p style={{ fontSize: 12, color: '#5d7a66', margin: 0 }}>Belum ada catatan.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {health.map((h) => (
              <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#0e1710', border: '1px solid #1e2f23', borderRadius: 7, padding: '7px 9px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12, color: '#e7f5e9' }}>{h.condition}</div>
                  <div style={{ fontSize: 10.5, color: '#7f9f88', marginTop: 1 }}>
                    {new Date(h.recorded_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {h.weight != null && ` - ${h.weight} kg`}
                    {h.notes ? ` - ${h.notes}` : ''}
                  </div>
                </div>
                <button onClick={() => delHealth(h.id)} title="Hapus catatan" style={{ background: 'none', border: 'none', color: '#7f2626', cursor: 'pointer', fontSize: 15, padding: 4 }}>
                  x
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: '#101a12', border: '1px solid #1e2f23', borderRadius: 8, padding: '7px 9px' }}>
      <div style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: 0.7, color: '#7f9f88' }}>{label}</div>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#e7f5e9', marginTop: 2 }}>{value}</div>
    </div>
  );
}
