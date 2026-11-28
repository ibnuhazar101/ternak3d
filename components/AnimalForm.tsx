'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import type { Animal, Paddock, Status } from '@/lib/types';
import { STATUS_LABEL } from '@/lib/types';

const input: React.CSSProperties = {
  width: '100%',
  background: '#0e1710',
  border: '1px solid #22372a',
  borderRadius: 8,
  padding: '9px 10px',
  color: '#e7f5e9',
  fontSize: 13,
  minHeight: 40,
  outline: 'none',
};

const label: React.CSSProperties = {
  fontSize: 10.5,
  textTransform: 'uppercase',
  letterSpacing: 0.8,
  color: '#7f9f88',
  marginBottom: 4,
  display: 'block',
};

interface Props {
  animal: Animal | null; // null = create mode
  paddocks: Paddock[];
  onSaved: () => void;
  onCancel: () => void;
  onDeleted?: () => void;
}

export default function AnimalForm({ animal, paddocks, onSaved, onCancel, onDeleted }: Props) {
  const [tag, setTag] = useState('');
  const [species, setSpecies] = useState<'sapi' | 'kambing'>('sapi');
  const [breed, setBreed] = useState('');
  const [sex, setSex] = useState<'jantan' | 'betina'>('betina');
  const [birthDate, setBirthDate] = useState('');
  const [status, setStatus] = useState<Status>('sehat');
  const [paddockId, setPaddockId] = useState('');
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (animal) {
      setTag(animal.tag);
      setSpecies(animal.species);
      setBreed(animal.breed);
      setSex(animal.sex);
      setBirthDate(animal.birth_date.slice(0, 10));
      setStatus(animal.status);
      setPaddockId(animal.paddock_id ?? '');
      setWeight(animal.actual_weight != null ? String(animal.actual_weight) : '');
      setNotes(animal.notes ?? '');
    } else {
      setTag('');
      setSpecies('sapi');
      setBreed('');
      setSex('betina');
      setBirthDate('');
      setStatus('sehat');
      setPaddockId('');
      setWeight('');
      setNotes('');
    }
    setError('');
    setConfirmDelete(false);
  }, [animal]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const payload: any = {
      tag,
      species,
      breed,
      sex,
      birthDate,
      status,
      paddockId: paddockId || null,
      actualWeight: weight.trim() === '' ? null : Number(weight),
      notes: notes.trim() || null,
    };
    try {
      if (animal) await api.updateAnimal(animal.id, payload);
      else await api.createAnimal(payload);
      onSaved();
    } catch (err: any) {
      setError(err?.message ?? 'Gagal menyimpan');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!animal) return;
    setBusy(true);
    try {
      await api.deleteAnimal(animal.id);
      onDeleted?.();
    } catch (err: any) {
      setError(err?.message ?? 'Gagal menghapus');
      setBusy(false);
    }
  };

  const matchingPaddocks = paddocks.filter((p) => p.species === species);

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 13.5, color: '#e7f5e9' }}>
          {animal ? `Edit ${animal.tag}` : 'Tambah ternak baru'}
        </strong>
        <button
          type="button"
          onClick={onCancel}
          style={{ background: 'none', border: 'none', color: '#7f9f88', fontSize: 12, cursor: 'pointer' }}
        >
          Tutup
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div>
          <span style={label}>Tag</span>
          <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder="SP-007" required style={input} />
        </div>
        <div>
          <span style={label}>Bangsa</span>
          <input value={breed} onChange={(e) => setBreed(e.target.value)} placeholder="Limousin" required style={input} />
        </div>
        <div>
          <span style={label}>Spesies</span>
          <select value={species} onChange={(e) => setSpecies(e.target.value as any)} style={input}>
            <option value="sapi">Sapi</option>
            <option value="kambing">Kambing</option>
          </select>
        </div>
        <div>
          <span style={label}>Jenis kelamin</span>
          <select value={sex} onChange={(e) => setSex(e.target.value as any)} style={input}>
            <option value="betina">Betina</option>
            <option value="jantan">Jantan</option>
          </select>
        </div>
        <div>
          <span style={label}>Tanggal lahir</span>
          <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required style={input} />
        </div>
        <div>
          <span style={label}>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status)} style={input}>
            {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span style={label}>Kandang</span>
          <select value={paddockId} onChange={(e) => setPaddockId(e.target.value)} style={input}>
            <option value="">- belum ada -</option>
            {matchingPaddocks.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span style={label}>Bobot (kg)</span>
          <input
            type="number"
            step="0.1"
            min="0"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="opsional"
            style={input}
          />
        </div>
      </div>

      <div>
        <span style={label}>Catatan</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="opsional"
          style={{ ...input, resize: 'vertical', minHeight: 56 }}
        />
      </div>

      {error && (
        <div style={{ background: '#2a1414', border: '1px solid #7f2626', borderRadius: 8, padding: '8px 10px', color: '#fca5a5', fontSize: 12 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="submit"
          disabled={busy}
          style={{ flex: 1, background: busy ? '#2c4534' : '#4ade80', color: '#06210f', border: 'none', borderRadius: 8, padding: '11px 14px', fontSize: 13, fontWeight: 700, cursor: busy ? 'default' : 'pointer', minHeight: 42 }}
        >
          {busy ? 'Menyimpan...' : animal ? 'Simpan perubahan' : 'Tambah ternak'}
        </button>

        {animal &&
          (confirmDelete ? (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              style={{ background: '#7f2626', color: '#fff', border: 'none', borderRadius: 8, padding: '11px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', minHeight: 42 }}
            >
              Yakin hapus?
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              style={{ background: 'transparent', color: '#f87171', border: '1px solid #7f2626', borderRadius: 8, padding: '11px 14px', fontSize: 13, cursor: 'pointer', minHeight: 42 }}
            >
              Hapus
            </button>
          ))}
      </div>
    </form>
  );
}
