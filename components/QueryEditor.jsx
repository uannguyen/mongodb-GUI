'use client';

import { useState, useRef } from 'react';
import { Play, X, Loader2 } from 'lucide-react';

// Safely parse a MongoDB shell-like query string into a structured object
function parseShellQuery(inputStr, colName) {
  // eslint-disable-next-line no-new-func
  const evaluateQuery = new Function(`
    const ObjectId = (id) => ({ "$oid": String(id) });
    const ISODate = (date) => ({ "$date": date });
    const NumberInt = (n) => typeof n === 'number' ? n : parseInt(n, 10);
    const NumberLong = (n) => typeof n === 'number' ? n : parseInt(n, 10);

    let result = { type: 'find', query: {} };
    
    const getCollection = (c) => {
      return {
        find: (q, p) => {
          result.type = 'find';
          if (q !== undefined) result.query = q;
          if (p !== undefined) result.projection = p;
          const chain = {
            sort: (s) => { result.sort = s; return chain; },
            limit: (l) => { result.limit = l; return chain; },
            explain: (e) => { result.explain = e || 'queryPlanner'; return chain; }
          };
          return chain;
        },
        aggregate: (pipeline) => {
          result.type = 'aggregate';
          if (pipeline !== undefined) result.query = pipeline;
          const chain = {
            explain: (e) => { result.explain = e || 'queryPlanner'; return chain; }
          };
          return chain;
        },
        count: (q) => {
          result.type = 'count';
          if (q !== undefined) result.query = q;
          return {
            explain: (e) => { result.explain = e || 'queryPlanner'; return this; }
          };
        },
        distinct: (f, q) => {
          result.type = 'distinct';
          result.options = { field: f };
          if (q !== undefined) result.query = q;
          return {};
        }
      };
    };
    
    const db = { 
      getCollection,
      // Support direct property access e.g., db.configs.find() if needed, though getCollection is safer
    };
    db['${colName}'] = getCollection('${colName}');

    try {
      // Evaluate the user input string
      ${inputStr};
    } catch (e) {
      throw new Error("Invalid query syntax: " + e.message);
    }
    
    return result;
  `);

  return evaluateQuery();
}

export default function QueryEditor({ db, col, addToast }) {
  const [query, setQuery] = useState(`db.getCollection('${col}').find({\n  \n})`);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const textareaRef = useRef(null);

  const executeQuery = async () => {
    if (!query.trim()) return;
    setLoading(true);
    
    try {
      let parsedPayload;
      
      // If it looks like a pure JSON object, wrap it in a find
      if (query.trim().startsWith('{')) {
        let jsonQ;
        // eslint-disable-next-line no-new-func
        const parseJsonFallback = new Function(`
          const ObjectId = (id) => ({ "$oid": String(id) });
          const ISODate = (date) => ({ "$date": date });
          return (${query.trim()});
        `);
        jsonQ = parseJsonFallback();
        parsedPayload = { type: 'find', query: jsonQ };
      } else {
        // Evaluate shell script
        parsedPayload = parseShellQuery(query, col);
      }

      const res = await fetch(
        `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/query`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsedPayload),
        }
      );
      
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      setResult(data);
      if (!data.result?.queryPlanner) {
        addToast(`Query executed: ${data.count || 1} result(s)`);
      } else {
        addToast(`Explain plan generated`);
      }
    } catch (error) {
      addToast(error.message, 'error');
      setResult({ error: error.message });
    }
    
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      executeQuery();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const value = e.target.value;
      setQuery(value.substring(0, start) + '  ' + value.substring(end));
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      }, 0);
    }
  };

  return (
    <div
      className="border-b shrink-0 flex flex-col"
      style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
    >
      <div className="flex items-center gap-2 px-4 py-2 border-b" style={{ borderColor: 'var(--border-color)' }}>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>MongoDB Shell</span>
        <div className="flex-1" />
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Ctrl+Enter to run</span>
        <button
          onClick={executeQuery}
          disabled={loading}
          className="flex items-center gap-1 px-3 py-1.5 rounded text-xs cursor-pointer hover:opacity-80 disabled:opacity-50 transition-colors shadow-sm"
          style={{ background: 'var(--accent-green)', color: '#1e1e1e', fontWeight: 500 }}
          id="execute-query-button"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          Run
        </button>
      </div>

      <div className="flex" style={{ maxHeight: '300px' }}>
        {/* Query input */}
        <div className="flex-1 relative border-r" style={{ borderColor: 'var(--border-color)' }}>
          <textarea
            ref={textareaRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full h-full px-4 py-3 text-xs font-mono outline-none resize-none"
            style={{
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              minHeight: '100px',
              maxHeight: '200px',
            }}
            spellCheck={false}
            placeholder={`db.getCollection('${col}').find({}).sort({ _id: -1 }).limit(50)`}
            id="query-editor-textarea"
          />
        </div>

        {/* Result preview */}
        {result && (
          <div
            className="flex-1 overflow-auto relative"
            style={{ maxHeight: '200px', background: 'var(--bg-primary)' }}
          >
            <div className="sticky top-0 flex items-center justify-between px-3 py-1.5 border-b z-10" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)' }}>
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {result.error ? 'Error' : (result.result?.queryPlanner ? 'Explain Output' : `Results: ${result.count}`)}
              </span>
              <button
                onClick={() => setResult(null)}
                className="p-1 rounded cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <pre className="px-3 py-2 text-xs font-mono" style={{
              color: result.error ? 'var(--accent-red)' : 'var(--text-primary)',
            }}>
              {result.error || JSON.stringify(result.result, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
