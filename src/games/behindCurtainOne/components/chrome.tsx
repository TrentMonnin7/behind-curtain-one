import { useEffect, useRef, type ReactNode } from 'react';
import { useMuted } from '../hooks/hooks';
import { GameButton, IconButton, SpeakerIcon } from './ui';

export function MuteButton() {
  const [muted, setMuted] = useMuted();
  return (
    <IconButton
      label={muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'}
      aria-pressed={muted}
      className="bco-iconbtn--mute"
      onClick={() => setMuted(!muted)}
    >
      <SpeakerIcon muted={muted} />
    </IconButton>
  );
}

export function TopBar({ left, center, right, className = '' }: { left?: ReactNode; center?: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={`bco-topbar ${className}`}>
      <div className="bco-topbar__side">{left}</div>
      <div className="bco-topbar__center">{center}</div>
      <div className="bco-topbar__side bco-topbar__side--right">
        {right}
        <MuteButton />
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ title, body, confirmLabel, cancelLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="bco-dialog-backdrop">
      <div className="bco-dialog" role="alertdialog" aria-modal="true" aria-labelledby="bco-dialog-title" aria-describedby="bco-dialog-body">
        <h2 id="bco-dialog-title" className="bco-dialog__title">{title}</h2>
        <p id="bco-dialog-body" className="bco-dialog__body">{body}</p>
        <div className="bco-dialog__actions">
          <GameButton ref={cancelRef} variant="gold" size="md" onClick={onCancel}>{cancelLabel}</GameButton>
          <GameButton variant="incorrect" size="md" onClick={onConfirm}>{confirmLabel}</GameButton>
        </div>
      </div>
    </div>
  );
}
