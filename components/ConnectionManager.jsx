'use client';

import { useState, useEffect } from 'react';
import { PlugZap, Plus, Edit2, Trash2, Copy, X, Server } from 'lucide-react';

export default function ConnectionManager({ onConnect, onClose, initialUri = '' }) {
  const [connections, setConnections] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mongodb-gui-connections-v2');
      if (saved) return JSON.parse(saved);
      // Migrate old data if exists
      const old = localStorage.getItem('mongodb-gui-connections');
      if (old) {
        const parsed = JSON.parse(old);
        return parsed.map((c, i) => ({
          id: `conn_${Date.now()}_${i}`,
          name: c.label === c.uri ? 'New Connection' : c.label,
          uri: c.uri,
        }));
      }
    }
    return [
      { id: 'default_1', name: 'Local MongoDB', uri: 'mongodb://localhost:27017' }
    ];
  });

  const [selectedId, setSelectedId] = useState(connections[0]?.id || null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', uri: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto select if initialUri matches
  useEffect(() => {
    if (initialUri) {
      const match = connections.find(c => c.uri === initialUri);
      if (match) setSelectedId(match.id);
    }
  }, [initialUri, connections]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('mongodb-gui-connections-v2', JSON.stringify(connections));
    }
  }, [connections]);

  const handleConnect = async () => {
    const conn = connections.find(c => c.id === selectedId);
    if (!conn) return;

    setLoading(true);
    setError('');
    try {
      await onConnect(conn.uri);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditForm({ name: 'New Connection', uri: 'mongodb://localhost:27017' });
    setEditingId('new');
  };

  const handleEdit = () => {
    if (!selectedId) return;
    const conn = connections.find(c => c.id === selectedId);
    if (conn) {
      setEditForm({ name: conn.name, uri: conn.uri });
      setEditingId(selectedId);
    }
  };

  const handleRemove = () => {
    if (!selectedId) return;
    if (confirm('Are you sure you want to remove this connection?')) {
      const newConns = connections.filter(c => c.id !== selectedId);
      setConnections(newConns);
      if (selectedId === selectedId) {
        setSelectedId(newConns[0]?.id || null);
      }
    }
  };

  const handleClone = () => {
    if (!selectedId) return;
    const conn = connections.find(c => c.id === selectedId);
    if (conn) {
      const newConn = { ...conn, id: `conn_${Date.now()}`, name: `${conn.name} (Copy)` };
      setConnections([...connections, newConn]);
      setSelectedId(newConn.id);
    }
  };

  const handleSaveEdit = () => {
    if (!editForm.name.trim() || !editForm.uri.trim()) return;
    if (editingId === 'new') {
      const newConn = { id: `conn_${Date.now()}`, name: editForm.name, uri: editForm.uri };
      setConnections([...connections, newConn]);
      setSelectedId(newConn.id);
    } else {
      setConnections(connections.map(c => 
        c.id === editingId ? { ...c, name: editForm.name, uri: editForm.uri } : c
      ));
    }
    setEditingId(null);
  };

  return (
    <div className="flex-1 flex flex-col pt-10 items-center overflow-auto" style={{ background: 'var(--bg-primary)' }}>
      <div 
        className="w-full max-w-3xl rounded-lg border shadow-lg animate-slide-in overflow-hidden flex flex-col"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', height: '500px' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b shrink-0" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)' }}>
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            <Server className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} />
            MongoDB Connections
          </div>
          {onClose && (
            <button onClick={onClose} className="p-1 rounded hover:opacity-80 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Toolbar */}
        {!editingId && (
          <div className="flex items-center gap-4 px-4 py-2 border-b shrink-0 text-xs" style={{ borderColor: 'var(--border-color)' }}>
            <span className="text-muted">Actions:</span>
            <div className="flex items-center gap-1">
              <button onClick={handleCreate} className="flex items-center gap-1 text-accent-blue hover:underline cursor-pointer" style={{ color: 'var(--accent-blue)' }}>Create</button>
              <span className="text-muted" style={{ color: 'var(--text-muted)' }}>,</span>
              <button onClick={handleEdit} disabled={!selectedId} className="flex items-center gap-1 text-accent-blue hover:underline cursor-pointer disabled:opacity-50 disabled:no-underline" style={{ color: 'var(--accent-blue)' }}>edit</button>
              <span className="text-muted" style={{ color: 'var(--text-muted)' }}>,</span>
              <button onClick={handleRemove} disabled={!selectedId} className="flex items-center gap-1 text-accent-blue hover:underline cursor-pointer disabled:opacity-50 disabled:no-underline" style={{ color: 'var(--accent-blue)' }}>remove</button>
              <span className="text-muted" style={{ color: 'var(--text-muted)' }}>,</span>
              <button onClick={handleClone} disabled={!selectedId} className="flex items-center gap-1 text-accent-blue hover:underline cursor-pointer disabled:opacity-50 disabled:no-underline" style={{ color: 'var(--accent-blue)' }}>clone</button>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-hidden flex flex-col bg-[var(--bg-primary)]">
          {editingId ? (
            // Edit Form
            <div className="p-6 flex-1 overflow-y-auto">
              <h3 className="text-sm font-medium mb-4" style={{ color: 'var(--text-primary)' }}>
                {editingId === 'new' ? 'Create Connection' : 'Edit Connection'}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded text-sm outline-none transition-colors border"
                    style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>Connection String (URI)</label>
                  <textarea
                    value={editForm.uri}
                    onChange={e => setEditForm({ ...editForm, uri: e.target.value })}
                    className="w-full px-3 py-2 rounded text-sm outline-none transition-colors border font-mono resize-none h-24"
                    style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>
              <div className="flex gap-2 mt-6 justify-end">
                <button 
                  onClick={() => setEditingId(null)} 
                  className="px-4 py-2 rounded text-xs cursor-pointer border hover:opacity-80"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveEdit} 
                  disabled={!editForm.name.trim() || !editForm.uri.trim()}
                  className="px-4 py-2 rounded text-xs cursor-pointer hover:opacity-80 disabled:opacity-50"
                  style={{ background: 'var(--accent-green)', color: '#1e1e1e', fontWeight: 500 }}
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            // Connections Table
            <div className="flex-1 overflow-auto border-b" style={{ borderColor: 'var(--border-color)' }}>
              <table className="w-full text-left text-xs border-collapse">
                <thead className="sticky top-0 shadow-sm" style={{ background: 'var(--bg-tertiary)' }}>
                  <tr>
                    <th className="font-normal px-3 py-2 border-b border-r" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>Name</th>
                    <th className="font-normal px-3 py-2 border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>Address (URI)</th>
                  </tr>
                </thead>
                <tbody>
                  {connections.map(conn => (
                    <tr 
                      key={conn.id} 
                      onClick={() => setSelectedId(conn.id)}
                      onDoubleClick={handleConnect}
                      className="cursor-pointer transition-colors"
                      style={{ 
                        background: selectedId === conn.id ? 'var(--bg-active)' : 'transparent',
                        color: selectedId === conn.id ? '#fff' : 'var(--text-primary)'
                      }}
                    >
                      <td className="px-3 py-2 border-b border-r truncate max-w-[200px]" style={{ borderColor: 'var(--border-color)' }}>
                        <div className="flex items-center gap-2">
                          <Server className="w-3.5 h-3.5 shrink-0 opacity-70" />
                          <span className="truncate">{conn.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 border-b truncate max-w-[400px]" style={{ borderColor: 'var(--border-color)', opacity: selectedId === conn.id ? 1 : 0.8 }}>
                        {conn.uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@')}
                      </td>
                    </tr>
                  ))}
                  {connections.length === 0 && (
                    <tr>
                      <td colSpan="2" className="px-3 py-6 text-center italic" style={{ color: 'var(--text-muted)' }}>
                        No connections found. Click Create to add one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        {!editingId && (
          <div className="px-4 py-3 flex items-center justify-between shrink-0" style={{ background: 'var(--bg-tertiary)' }}>
            <div className="text-xs text-red-400" style={{ color: 'var(--accent-red)' }}>
              {error}
            </div>
            <div className="flex items-center gap-2">
              {onClose && (
                <button 
                  onClick={onClose} 
                  className="px-4 py-1.5 rounded text-xs cursor-pointer border hover:opacity-80 flex items-center gap-1.5"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              )}
              <button 
                onClick={handleConnect} 
                disabled={!selectedId || loading}
                className="px-4 py-1.5 rounded text-xs cursor-pointer hover:opacity-80 disabled:opacity-50 flex items-center gap-1.5"
                style={{ background: 'var(--bg-active)', color: '#fff' }}
              >
                <PlugZap className="w-3.5 h-3.5" />
                {loading ? 'Connecting...' : 'Connect'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
