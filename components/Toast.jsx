'use client';

import { CheckCircle2, XCircle, Info } from 'lucide-react';

export default function Toast({ toasts }) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg animate-slide-in min-w-64"
          style={{
            background: toast.type === 'error' ? '#3a1d1d' : toast.type === 'info' ? '#1d2a3a' : '#1d3a2a',
            border: `1px solid ${
              toast.type === 'error' ? 'rgba(244,71,71,0.3)' : toast.type === 'info' ? 'rgba(86,156,214,0.3)' : 'rgba(78,201,176,0.3)'
            }`,
          }}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-red)' }} />
          ) : toast.type === 'info' ? (
            <Info className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-blue)' }} />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-green)' }} />
          )}
          <span className="text-xs" style={{ color: 'var(--text-primary)' }}>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
