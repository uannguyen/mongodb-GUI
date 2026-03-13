'use client';

import { useState } from 'react';
import { PlugZap, Loader2, Clock } from 'lucide-react';

const DEFAULT_CONNECTIONS = [
  { label: 'Local MongoDB', uri: 'mongodb://localhost:27017' },
  { label: 'Local with Auth', uri: 'mongodb://admin:password@localhost:27017' },
];

export default function ConnectionForm({ onConnect }) {
  const [uri, setUri] = useState('mongodb://localhost:27017');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedConnections, setSavedConnections] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mongodb-gui-connections');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const handleConnect = async (e) => {
    e.preventDefault();
    if (!uri.trim()) return;

    setLoading(true);
    setError('');

    try {
      await onConnect(uri);
      // Save to recent connections
      const newConn = { uri, label: uri, timestamp: Date.now() };
      const updated = [newConn, ...savedConnections.filter(c => c.uri !== uri)].slice(0, 10);
      setSavedConnections(updated);
      if (typeof window !== 'undefined') {
        localStorage.setItem('mongodb-gui-connections', JSON.stringify(updated));
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  const handleRemoveConnection = (uriToRemove) => {
    const updated = savedConnections.filter(c => c.uri !== uriToRemove);
    setSavedConnections(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('mongodb-gui-connections', JSON.stringify(updated));
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center" style={{ background: 'var(--bg-primary)' }}>
      <div
        className="w-full max-w-lg mx-4 rounded-lg border animate-slide-in"
        style={{
          background: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'rgba(78, 201, 176, 0.1)' }}>
              <PlugZap className="w-5 h-5" style={{ color: 'var(--accent-green)' }} />
            </div>
            <div>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                MongoDB Connection
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Enter your connection string to get started
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleConnect} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Connection String
            </label>
            <input
              type="text"
              value={uri}
              onChange={(e) => setUri(e.target.value)}
              placeholder="mongodb://localhost:27017"
              className="w-full px-3 py-2.5 rounded text-sm outline-none transition-colors"
              style={{
                background: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
              }}
              id="connection-uri-input"
              autoFocus
            />
          </div>

          {error && (
            <div className="px-3 py-2 rounded text-xs" style={{ background: 'rgba(244, 71, 71, 0.1)', color: 'var(--accent-red)' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !uri.trim()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-medium transition-opacity disabled:opacity-50 cursor-pointer"
            style={{
              background: 'var(--accent-green)',
              color: '#1e1e1e',
            }}
            id="connect-button"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlugZap className="w-4 h-4" />
            )}
            {loading ? 'Connecting...' : 'Connect'}
          </button>
        </form>

        {/* Quick connect presets */}
        <div className="px-6 pb-4 space-y-2">
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Quick Connect</p>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_CONNECTIONS.map(conn => (
              <button
                key={conn.uri}
                onClick={() => setUri(conn.uri)}
                className="px-2.5 py-1 rounded text-xs transition-colors cursor-pointer hover:opacity-80"
                style={{
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {conn.label}
              </button>
            ))}
          </div>
        </div>

        {/* Recent connections */}
        {savedConnections.length > 0 && (
          <div className="px-6 pb-4">
            <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Recent Connections</p>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {savedConnections.map(conn => (
                <div
                  key={conn.uri}
                  className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors group"
                  style={{ background: 'var(--bg-tertiary)' }}
                >
                  <Clock className="w-3 h-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
                  <button
                    onClick={() => setUri(conn.uri)}
                    className="text-xs truncate flex-1 text-left cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {conn.uri.substring(0, 50)}{conn.uri.length > 50 ? '...' : ''}
                  </button>
                  <button
                    onClick={() => handleRemoveConnection(conn.uri)}
                    className="text-xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    style={{ color: 'var(--accent-red)' }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
