'use client';

import { useState, useEffect, useMemo } from 'react';
import { Search, Database, ChevronRight, ChevronDown, Table2, RefreshCw } from 'lucide-react';

export default function Sidebar({ onSelectCollection, selectedDb, selectedCol, addToast }) {
  const [databases, setDatabases] = useState([]);
  const [collections, setCollections] = useState({});
  const [expanded, setExpanded] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDatabases();
  }, []);

  const loadDatabases = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/databases');
      const data = await res.json();
      if (data.databases) {
        setDatabases(data.databases);
        // Auto-expand all databases
        const exp = {};
        for (const db of data.databases) {
          exp[db.name] = true;
          await loadCollections(db.name);
        }
        setExpanded(exp);
      }
    } catch (error) {
      addToast('Failed to load databases', 'error');
    }
    setLoading(false);
  };

  const loadCollections = async (dbName) => {
    try {
      const res = await fetch(`/api/databases/${encodeURIComponent(dbName)}/collections`);
      const data = await res.json();
      if (data.collections) {
        setCollections(prev => ({ ...prev, [dbName]: data.collections }));
      }
    } catch (error) {
      addToast(`Failed to load collections for ${dbName}`, 'error');
    }
  };

  const toggleDb = async (dbName) => {
    const isExpanded = !expanded[dbName];
    setExpanded(prev => ({ ...prev, [dbName]: isExpanded }));
    if (isExpanded && !collections[dbName]) {
      await loadCollections(dbName);
    }
  };

  // Filter collections based on search term
  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) {
      return databases.map(db => ({
        ...db,
        filteredCollections: collections[db.name] || [],
      }));
    }

    const term = searchTerm.toLowerCase();
    return databases
      .map(db => {
        const dbCollections = collections[db.name] || [];
        const filtered = dbCollections.filter(col =>
          col.name.toLowerCase().includes(term)
        );
        return { ...db, filteredCollections: filtered };
      })
      .filter(db => db.filteredCollections.length > 0 || db.name.toLowerCase().includes(term));
  }, [databases, collections, searchTerm]);

  const formatSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <aside
      className="flex flex-col border-r shrink-0 select-none"
      style={{
        width: '280px',
        background: 'var(--bg-secondary)',
        borderColor: 'var(--border-color)',
      }}
    >
      {/* Search box */}
      <div className="p-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
        <div
          className="flex items-center gap-2 px-2.5 py-1.5 rounded"
          style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}
        >
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search collections..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-transparent border-none outline-none text-xs flex-1 placeholder-current"
            style={{ color: 'var(--text-primary)' }}
            id="sidebar-search"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="text-xs cursor-pointer hover:opacity-80"
              style={{ color: 'var(--text-muted)' }}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Refresh button */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b" style={{ borderColor: 'var(--border-color)' }}>
        <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Explorer
        </span>
        <button
          onClick={loadDatabases}
          className="p-1 rounded hover:opacity-80 transition-opacity cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
          title="Refresh"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Tree view */}
      <div className="flex-1 overflow-y-auto py-1">
        {filteredData.map(db => (
          <div key={db.name} className="animate-fade-in">
            {/* Database node */}
            <div
              className="tree-node flex items-center gap-1.5 px-2 py-1 cursor-pointer"
              onClick={() => toggleDb(db.name)}
            >
              {expanded[db.name] ? (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
              )}
              <Database className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-green)' }} />
              <span className="text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                {db.name}
              </span>
              {db.sizeOnDisk > 0 && (
                <span className="text-xs ml-auto" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                  {formatSize(db.sizeOnDisk)}
                </span>
              )}
            </div>

            {/* Collections */}
            {(expanded[db.name] || searchTerm) && db.filteredCollections.map(col => (
              <div
                key={`${db.name}-${col.name}`}
                className={`tree-node flex items-center gap-1.5 pl-7 pr-2 py-1 cursor-pointer ${
                  selectedDb === db.name && selectedCol === col.name ? 'active' : ''
                }`}
                onClick={() => onSelectCollection(db.name, col.name)}
              >
                <Table2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-yellow)' }} />
                <span className="text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                  {searchTerm ? highlightMatch(col.name, searchTerm) : col.name}
                </span>
              </div>
            ))}
          </div>
        ))}

        {filteredData.length === 0 && !loading && (
          <div className="px-3 py-4 text-center">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {searchTerm ? `No collections matching "${searchTerm}"` : 'No databases found'}
            </p>
          </div>
        )}

        {loading && (
          <div className="px-3 py-4 text-center">
            <p className="text-xs animate-pulse-slow" style={{ color: 'var(--text-muted)' }}>Loading...</p>
          </div>
        )}
      </div>
    </aside>
  );
}

function highlightMatch(text, term) {
  const idx = text.toLowerCase().indexOf(term.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.substring(0, idx)}
      <span style={{ color: 'var(--accent-green)', fontWeight: 600 }}>
        {text.substring(idx, idx + term.length)}
      </span>
      {text.substring(idx + term.length)}
    </>
  );
}
