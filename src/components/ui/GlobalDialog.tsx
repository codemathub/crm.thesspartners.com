import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { themeTokens } from '../../theme/tokens';

type DialogRequest =
  | {
      kind: 'confirm';
      title: string;
      message: string;
      confirmLabel?: string;
      danger?: boolean;
      resolve: (ok: boolean) => void;
    }
  | {
      kind: 'prompt';
      title: string;
      message: string;
      defaultValue?: string;
      placeholder?: string;
      confirmLabel?: string;
      resolve: (val: string | null) => void;
    }
  | {
      kind: 'alert';
      title: string;
      message: string;
      variant?: 'info' | 'success' | 'error';
      resolve: () => void;
    };

type Listener = (req: DialogRequest) => void;
const listeners = new Set<Listener>();

function enqueueDialog(req: DialogRequest) {
  listeners.forEach((fn) => fn(req));
}

export function uiConfirm(message: string, title = 'Please Confirm', danger = true): Promise<boolean> {
  return new Promise((resolve) => {
    enqueueDialog({ kind: 'confirm', title, message, danger, resolve });
  });
}

export function uiPrompt(
  message: string,
  defaultValue = '',
  title = 'Enter Details',
  placeholder = 'Type here...'
): Promise<string | null> {
  return new Promise((resolve) => {
    enqueueDialog({ kind: 'prompt', title, message, defaultValue, placeholder, resolve });
  });
}

export function uiAlert(
  message: string,
  title = 'Notice',
  variant: 'info' | 'success' | 'error' = 'info'
): Promise<void> {
  return new Promise((resolve) => {
    enqueueDialog({ kind: 'alert', title, message, variant, resolve });
  });
}

export const GlobalDialogHost: React.FC = () => {
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  const [inputVal, setInputVal] = useState('');

  useEffect(() => {
    const handler: Listener = (req) => {
      setQueue((prev) => [...prev, req]);
      if (req.kind === 'prompt') {
        setInputVal(req.defaultValue ?? '');
      }
    };
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  const current = queue[0] || null;

  useEffect(() => {
    if (current?.kind === 'prompt') {
      setInputVal(current.defaultValue ?? '');
    }
  }, [current]);

  if (!current) return null;

  const pop = () => setQueue((prev) => prev.slice(1));

  const handleCancel = () => {
    if (current.kind === 'confirm') current.resolve(false);
    else if (current.kind === 'prompt') current.resolve(null);
    else current.resolve();
    pop();
  };

  const handleConfirm = () => {
    if (current.kind === 'confirm') current.resolve(true);
    else if (current.kind === 'prompt') current.resolve(inputVal);
    else current.resolve();
    pop();
  };

  const isDanger =
    (current.kind === 'confirm' && current.danger !== false) ||
    (current.kind === 'alert' && current.variant === 'error');
  const isSuccess = current.kind === 'alert' && current.variant === 'success';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={handleCancel}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          boxShadow: '0 20px 45px rgba(15, 23, 42, 0.25)',
          border: `1px solid ${themeTokens.colors.border}`,
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: `1px solid ${themeTokens.colors.border}`,
            backgroundColor: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDanger ? '#FEE2E2' : isSuccess ? '#DCFCE7' : '#DBEAFE',
                color: isDanger ? '#DC2626' : isSuccess ? '#16A34A' : '#1D4ED8',
              }}
            >
              {isDanger ? <AlertTriangle size={17} /> : isSuccess ? <CheckCircle2 size={17} /> : <Info size={17} />}
            </div>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0F172A' }}>{current.title}</h3>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: '#64748B',
              padding: '4px',
              display: 'flex',
              borderRadius: '6px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5, color: '#334155', whiteSpace: 'pre-line' }}>
            {current.message}
          </p>
          {current.kind === 'prompt' && (
            <input
              autoFocus
              type="text"
              value={inputVal}
              placeholder={current.placeholder}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirm();
                if (e.key === 'Escape') handleCancel();
              }}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13.5px',
                color: '#0F172A',
                outline: 'none',
              }}
            />
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px',
            padding: '12px 20px',
            backgroundColor: '#F8FAFC',
            borderTop: `1px solid ${themeTokens.colors.border}`,
          }}
        >
          {current.kind !== 'alert' && (
            <button
              type="button"
              onClick={handleCancel}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                color: '#334155',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: isDanger ? '#DC2626' : '#1D4ED8',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {current.kind === 'confirm'
              ? current.confirmLabel || (isDanger ? 'Confirm' : 'Continue')
              : current.kind === 'prompt'
              ? current.confirmLabel || 'Save'
              : 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
};
