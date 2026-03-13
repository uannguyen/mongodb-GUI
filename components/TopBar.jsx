'use client';

import { Leaf, Unplug, PlugZap, Terminal } from 'lucide-react';

export default function TopBar({ connected, connectionUri, onDisconnect, onReconnect, onToggleQuery, showQueryEditor }) {
  const displayUri = connectionUri
    ? connectionUri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@').substring(0, 60)
    : '';

  return (
    <header
      className="flex items-center justify-between px-4 h-12 border-b select-none shrink-0"
      style={{
        background: 'var(--bg-secondary)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div className="flex items-center gap-3">
        <Leaf className="w-5 h-5" style={{ color: 'var(--accent-green)' }} />
        <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
          MongoDB GUI
        </span>
        {connected && (
          <span className="text-xs px-2 py-0.5 rounded" style={{ color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}>
            {displayUri}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {connected && (
          <>
            <button
              onClick={onToggleQuery}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs transition-colors cursor-pointer"
              style={{
                background: showQueryEditor ? 'var(--bg-active)' : 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
              title="Toggle Query Editor"
            >
              <Terminal className="w-3.5 h-3.5" />
              Query
            </button>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded text-xs" style={{ color: 'var(--accent-green)' }}>
              <span className="w-2 h-2 rounded-full animate-pulse-slow" style={{ background: 'var(--accent-green)' }}></span>
              Connected
            </div>
            <button
              onClick={onDisconnect}
              className="flex items-center gap-1 px-2 py-1.5 rounded text-xs hover:opacity-80 transition-opacity cursor-pointer"
              style={{ color: 'var(--accent-red)' }}
              title="Disconnect"
            >
              <Unplug className="w-3.5 h-3.5" />
            </button>
          </>
        )}
        {!connected && (
          <button
            onClick={onReconnect}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs transition-colors cursor-pointer"
            style={{
              background: 'var(--bg-active)',
              color: 'var(--text-primary)',
            }}
          >
            <PlugZap className="w-3.5 h-3.5" />
            Connect
          </button>
        )}
      </div>
    </header>
  );
}
