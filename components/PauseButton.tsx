'use client';

interface Props {
  paused: boolean;
  onToggle: () => void;
}

/**
 * The label always describes what the button DOES, not the current state:
 * running -> shows a pause icon; paused -> shows a play icon.
 */
export default function PauseButton({ paused, onToggle }: Props) {
  return (
    <button
      onClick={onToggle}
      aria-pressed={paused}
      title={paused ? 'Lanjutkan gerakan hewan' : 'Jeda gerakan hewan'}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        border: `1px solid ${paused ? '#5f8a6b' : '#22372a'}`,
        background: paused ? '#2a3f2f' : 'rgba(10,18,12,.85)',
        backdropFilter: 'blur(8px)',
        borderRadius: 9,
        padding: '7px 12px',
        color: paused ? '#a7f3c0' : '#e7f5e9',
        fontSize: 12,
        fontWeight: 600,
        cursor: 'pointer',
        minHeight: 36,
        whiteSpace: 'nowrap',
      }}
    >
      {paused ? (
        <>
          <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
            <path d="M2 1.5 L10.5 6 L2 10.5 Z" fill="currentColor" />
          </svg>
          Lanjut
        </>
      ) : (
        <>
          <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden>
            <rect x="2" y="1.5" width="2.8" height="9" rx="0.7" fill="currentColor" />
            <rect x="7.2" y="1.5" width="2.8" height="9" rx="0.7" fill="currentColor" />
          </svg>
          Jeda
        </>
      )}
    </button>
  );
}
