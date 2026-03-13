'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Download, Upload, Trash2, Pencil, Copy, ChevronLeft, ChevronRight, Filter, ChevronDown, ChevronRight as ChevronRightIcon } from 'lucide-react';
import DocumentEditor from './DocumentEditor';
import ExportImport from './ExportImport';

function parseMongoFilter(input, colName) {
  if (!input || !input.trim()) return { query: {} };
  
  // If it's just a raw JSON object
  if (input.trim().startsWith('{')) {
    try {
      // Attempt standard JSON parse first
      return { query: JSON.parse(input) };
    } catch (err) {
      // Fallback to JS object evaluation to support ObjectId, ISODate, etc.
      // eslint-disable-next-line no-new-func
      const evaluate = new Function(`
        const ObjectId = (id) => ({ "$oid": String(id) });
        const ISODate = (date) => ({ "$date": date });
        const NumberInt = (n) => typeof n === 'number' ? n : parseInt(n, 10);
        const NumberLong = (n) => typeof n === 'number' ? n : parseInt(n, 10);
        return { query: (${input}) };
      `);
      return evaluate();
    }
  }

  // If it's a shell query (e.g. db.collection.find().sort())
  // eslint-disable-next-line no-new-func
  const evaluateQuery = new Function(`
    const ObjectId = (id) => ({ "$oid": String(id) });
    const ISODate = (date) => ({ "$date": date });
    const NumberInt = (n) => typeof n === 'number' ? n : parseInt(n, 10);
    const NumberLong = (n) => typeof n === 'number' ? n : parseInt(n, 10);

    let result = { query: {} };
    
    const getCollection = (c) => {
      return {
        find: (q) => {
          if (q !== undefined) result.query = q;
          const chain = {
            sort: (s) => { result.sort = s; return chain; },
            skip: (k) => { result.skip = k; return chain; },
            limit: (l) => { result.limit = l; return chain; }
          };
          return chain;
        }
      };
    };
    
    const db = { getCollection };
    db['${colName}'] = getCollection('${colName}');

    try {
      ${input};
    } catch (e) {
      throw new Error("Invalid query syntax: " + e.message);
    }
    return result;
  `);

  return evaluateQuery();
}

export default function DocumentList({ db, col, onRefresh, addToast }) {
  const [documents, setDocuments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalCount: 0, totalPages: 0 });
  const [queryOpts, setQueryOpts] = useState({ query: '{}', sort: null, skip: null, limit: null });
  const filterInputRef = useRef(null);
  
  const [viewMode, setViewMode] = useState('tree'); // tree, table, text
  const [loading, setLoading] = useState(false);
  const [editDoc, setEditDoc] = useState(null);
  const [showAddDoc, setShowAddDoc] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);

  // Autocomplete state
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Initialize filter input only once
  useEffect(() => {
    if (filterInputRef.current && !filterInputRef.current.value) {
      filterInputRef.current.value = queryOpts.query === '{}' ? '' : queryOpts.query;
    }
  }, [queryOpts.query]);

  const loadDocuments = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const limitToUse = queryOpts.limit || pagination.limit;
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limitToUse.toString(),
        filter: queryOpts.query,
      });
      if (queryOpts.sort) params.append('sort', queryOpts.sort);
      if (queryOpts.skip !== null) params.append('skip', queryOpts.skip.toString());

      const res = await fetch(
        `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/documents?${params}`
      );
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setDocuments(data.documents || []);
      setPagination(data.pagination || { page: 1, limit: 20, totalCount: 0, totalPages: 0 });
    } catch (error) {
      addToast(error.message, 'error');
    }
    setLoading(false);
  }, [db, col, queryOpts, pagination.limit, addToast]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleFilterChange = (e) => {
    const val = e.target.value;
    
    if (documents.length === 0 || !val.includes('{')) {
      setShowSuggestions(false);
      return;
    }

    const allKeys = new Set();
    documents.forEach(d => Object.keys(d).forEach(k => allKeys.add(k)));
    const keysArr = Array.from(allKeys);

    let matchedKeys = keysArr;
    const match = val.match(/{\s*([a-zA-Z0-9_]+)$/);
    if (match) {
      matchedKeys = keysArr.filter(k => k.toLowerCase().startsWith(match[1].toLowerCase()));
    }

    if (matchedKeys.length > 0) {
      const newSuggestions = matchedKeys.map(k => {
        let example = '""';
        for (const d of documents) {
          if (d[k] !== undefined) {
            if (d[k].$oid) example = `ObjectId("${d[k].$oid}")`;
            else if (typeof d[k] === 'string') example = `"${d[k]}"`;
            else example = JSON.stringify(d[k]);
            break;
          }
        }
        return `{ "${k}": ${example} }`;
      });
      setSuggestions(newSuggestions.slice(0, 10)); // max 10
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const applySuggestion = (sug) => {
    if (filterInputRef.current) {
      filterInputRef.current.value = sug;
      setShowSuggestions(false);
      filterInputRef.current.focus();
    }
  };

  const handleApplyFilter = () => {
    const val = filterInputRef.current?.value || '{}';
    try {
      const parsed = parseMongoFilter(val, col);
      setQueryOpts({
        query: JSON.stringify(parsed.query || {}),
        sort: parsed.sort ? JSON.stringify(parsed.sort) : null,
        skip: parsed.skip !== undefined ? parsed.skip : null,
        limit: parsed.limit !== undefined ? parsed.limit : null,
      });
      setPagination(prev => ({ ...prev, page: 1 }));
    } catch (err) {
      addToast(`Invalid syntax: ${err.message}`, 'error');
    }
  };

  const handleDelete = async (docId) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      const res = await fetch(
        `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/documents/${encodeURIComponent(docId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (data.success) {
        addToast('Document deleted');
        loadDocuments(pagination.page);
      } else {
        addToast(data.error, 'error');
      }
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  const handleSaveDoc = async (doc, isNew = false) => {
    try {
      if (isNew) {
        const res = await fetch(
          `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/documents`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ document: doc }),
          }
        );
        const data = await res.json();
        if (data.success) {
          addToast('Document added');
          setShowAddDoc(false);
          loadDocuments(pagination.page);
        } else {
          addToast(data.error, 'error');
        }
      } else {
        const docId = doc._id?.$oid || doc._id;
        const res = await fetch(
          `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/documents/${encodeURIComponent(docId)}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ document: doc }),
          }
        );
        const data = await res.json();
        if (data.success) {
          addToast('Document updated');
          setEditDoc(null);
          loadDocuments(pagination.page);
        } else {
          addToast(data.error, 'error');
        }
      }
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  const handleCopy = (doc) => {
    navigator.clipboard.writeText(JSON.stringify(doc, null, 2));
    addToast('Copied to clipboard');
  };

  const getDocId = (doc) => {
    if (doc._id?.$oid) return doc._id.$oid;
    return String(doc._id);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Filter bar */}
      <div
        className="flex items-center gap-2 px-4 py-2 border-b shrink-0 relative"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', zIndex: 20 }}
      >
        <Filter className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
        <div className="flex-1 relative">
          <input
            type="text"
            ref={filterInputRef}
            onChange={handleFilterChange}
            onFocus={handleFilterChange}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setShowSuggestions(false);
                handleApplyFilter();
              }
            }}
            placeholder={`{ _id: ObjectId("...") } or db.${col}.find().sort({_id:-1}).skip(10).limit(50)`}
            className="w-full px-2 py-1.5 rounded text-xs outline-none font-mono"
            style={{
              background: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
            }}
            id="filter-input"
            autoComplete="off"
          />
          {showSuggestions && suggestions.length > 0 && (
            <div 
              className="absolute left-0 right-0 top-full mt-1 rounded shadow-lg border overflow-hidden max-h-48 overflow-y-auto"
              style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            >
              {suggestions.map((sug, i) => (
                <div 
                  key={i}
                  className="px-3 py-1.5 text-xs font-mono cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
                  style={{ color: 'var(--text-primary)' }}
                  onClick={() => applySuggestion(sug)}
                >
                  {sug}
                </div>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={handleApplyFilter}
          className="px-3 py-1.5 rounded text-xs transition-opacity hover:opacity-80 cursor-pointer"
          style={{ background: 'var(--accent-green)', color: '#1e1e1e', fontWeight: 500 }}
          id="apply-filter-button"
        >
          Find
        </button>
      </div>

      {/* Toolbar */}
      <div
        className="flex items-center justify-between px-4 py-2 border-b shrink-0"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center gap-2 max-w-[40%] overflow-hidden">
          <span className="text-xs font-medium truncate shrink-0" style={{ color: 'var(--accent-yellow)' }}>
            {db}
          </span>
          <span className="shrink-0" style={{ color: 'var(--text-muted)' }}>›</span>
          <span className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
            {col}
          </span>
          <span className="text-xs ml-2 px-1.5 py-0.5 rounded shrink-0" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-muted)', fontSize: '10px' }}>
            {pagination.totalCount} docs
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex bg-[var(--bg-tertiary)] p-0.5 rounded" style={{ border: '1px solid var(--border-color)' }}>
            <button 
              onClick={() => setViewMode('tree')} 
              className={`px-2 py-1 flex items-center gap-1 rounded-sm text-xs transition-colors cursor-pointer ${viewMode === 'tree' ? 'shadow-sm' : ''}`}
              style={{ background: viewMode === 'tree' ? 'var(--bg-secondary)' : 'transparent', color: viewMode === 'tree' ? 'var(--text-primary)' : 'var(--text-muted)' }}
            >
              Tree
            </button>
            <button 
              onClick={() => setViewMode('table')} 
              className={`px-2 py-1 flex items-center gap-1 rounded-sm text-xs transition-colors cursor-pointer ${viewMode === 'table' ? 'shadow-sm' : ''}`}
              style={{ background: viewMode === 'table' ? 'var(--bg-secondary)' : 'transparent', color: viewMode === 'table' ? 'var(--text-primary)' : 'var(--text-muted)' }}
            >
              Table
            </button>
            <button 
              onClick={() => setViewMode('text')} 
              className={`px-2 py-1 flex items-center gap-1 rounded-sm text-xs transition-colors cursor-pointer ${viewMode === 'text' ? 'shadow-sm' : ''}`}
              style={{ background: viewMode === 'text' ? 'var(--bg-secondary)' : 'transparent', color: viewMode === 'text' ? 'var(--text-primary)' : 'var(--text-muted)' }}
            >
              Text
            </button>
          </div>

          <div className="flex items-center gap-1.5 border-l pl-3" style={{ borderColor: 'var(--border-color)' }}>
            <button
              onClick={() => setShowAddDoc(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded text-xs transition-colors hover:opacity-80 cursor-pointer"
              style={{ background: 'var(--accent-green)', color: '#1e1e1e', fontWeight: 500 }}
              id="add-doc-button"
            >
              <Plus className="w-3 h-3 shrink-0" />
              Add
            </button>
            <button
              onClick={() => setShowExport(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded text-xs transition-colors hover:opacity-80 cursor-pointer"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
              id="export-button"
            >
              <Download className="w-3 h-3 shrink-0" />
              Export
            </button>
            <button
              onClick={() => setShowImport(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded text-xs transition-colors hover:opacity-80 cursor-pointer"
              style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
              id="import-button"
            >
              <Upload className="w-3 h-3 shrink-0" />
              Import
            </button>
          </div>
        </div>
      </div>

      {/* Documents list */}
      <div className="flex-1 overflow-y-auto bg-[var(--bg-primary)] p-4">
        {loading ? (
          <div className="text-center py-8">
            <p className="text-xs animate-pulse-slow" style={{ color: 'var(--text-muted)' }}>Loading documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {queryOpts.query !== '{}' || queryOpts.sort ? 'No documents match this filter' : 'No documents in this collection'}
            </p>
          </div>
        ) : (
          viewMode === 'table' ? (
            <TableView documents={documents} onEdit={setEditDoc} onDelete={handleDelete} onCopy={handleCopy} getDocId={getDocId} />
          ) : viewMode === 'tree' ? (
            <TreeTableView documents={documents} onEdit={setEditDoc} onDelete={handleDelete} onCopy={handleCopy} getDocId={getDocId} />
          ) : (
            <div className="space-y-2">
              {documents.map((doc, idx) => (
                <div
                  key={getDocId(doc) + idx}
                  className="rounded border group animate-fade-in"
                  style={{
                    background: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  {/* Document actions bar */}
                  <div
                    className="flex items-center justify-between px-3 py-1.5 border-b"
                    style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)' }}
                  >
                    <span className="text-xs font-mono" style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                      _id: {getDocId(doc)}
                    </span>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => setEditDoc(doc)}
                        className="p-1 rounded hover:opacity-80 cursor-pointer transition-colors"
                        style={{ color: 'var(--accent-blue)', background: 'var(--bg-primary)' }}
                        title="Edit"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleCopy(doc)}
                        className="p-1 rounded hover:opacity-80 cursor-pointer transition-colors"
                        style={{ color: 'var(--text-secondary)', background: 'var(--bg-primary)' }}
                        title="Copy"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(getDocId(doc))}
                        className="p-1 rounded hover:opacity-80 cursor-pointer transition-colors"
                        style={{ color: 'var(--accent-red)', background: 'var(--bg-primary)' }}
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  {/* Document Content */}
                  <div className="px-3 py-2 text-xs font-mono overflow-x-auto leading-5" style={{ color: 'var(--text-primary)' }}>
                    <pre className="text-[11px] font-mono m-0 opacity-90">{JSON.stringify(doc, null, 2)}</pre>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div
          className="flex items-center justify-between px-4 py-2 border-t shrink-0"
          style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        >
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => loadDocuments(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="p-1.5 rounded disabled:opacity-30 hover:opacity-80 transition-opacity cursor-pointer"
              style={{ color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => loadDocuments(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="p-1.5 rounded disabled:opacity-30 hover:opacity-80 transition-opacity cursor-pointer"
              style={{ color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {editDoc && (
        <DocumentEditor
          document={editDoc}
          onSave={(doc) => handleSaveDoc(doc, false)}
          onClose={() => setEditDoc(null)}
        />
      )}
      {showAddDoc && (
        <DocumentEditor
          document={{}}
          isNew
          onSave={(doc) => handleSaveDoc(doc, true)}
          onClose={() => setShowAddDoc(false)}
        />
      )}
      {showExport && (
        <ExportImport
          mode="export"
          db={db}
          col={col}
          addToast={addToast}
          onClose={() => setShowExport(false)}
        />
      )}
      {showImport && (
        <ExportImport
          mode="import"
          db={db}
          col={col}
          addToast={addToast}
          onClose={() => { setShowImport(false); loadDocuments(pagination.page); }}
        />
      )}
    </div>
  );
}

// A helper to determine type and value string, plus coloring
function getTypeAndValue(data) {
  if (data === null) return { type: 'Null', value: 'null', color: 'var(--text-muted)' };
  if (data === undefined) return { type: 'Undefined', value: 'undefined', color: 'var(--text-muted)' };
  if (typeof data === 'boolean') return { type: 'Boolean', value: data.toString(), color: 'var(--accent-blue)' };
  if (typeof data === 'number') {
    if (Number.isInteger(data)) return { type: 'Int32', value: data.toString(), color: 'var(--accent-green)' };
    return { type: 'Double', value: data.toString(), color: 'var(--accent-green)' };
  }
  if (typeof data === 'string') return { type: 'String', value: data, color: 'var(--accent-yellow)' };
  
  if (Array.isArray(data)) {
    return { type: 'Array', value: `[ ${data.length} elements ]`, color: 'var(--text-muted)', isComplex: true };
  }
  
  if (typeof data === 'object') {
    if (data.$oid) return { type: 'ObjectId', value: `ObjectId("${data.$oid}")`, color: 'var(--accent-yellow)', isComplex: false };
    if (data.$date) return { type: 'Date', value: data.$date, color: 'var(--accent-yellow)', isComplex: false };
    if (data.$numberInt) return { type: 'Int32', value: data.$numberInt, color: 'var(--accent-green)', isComplex: false };
    if (data.$numberLong) return { type: 'Int64', value: data.$numberLong, color: 'var(--accent-green)', isComplex: false };
    
    // Regular object
    const keys = Object.keys(data);
    return { type: 'Object', value: `{ ${keys.length} fields }`, color: 'var(--text-muted)', isComplex: true };
  }
  
  return { type: 'Unknown', value: String(data), color: 'var(--text-primary)', isComplex: false };
}

function TreeTableRow({ name, data, depth = 0, isRoot = false, onEdit, onDelete, onCopy, getDocId }) {
  const [expanded, setExpanded] = useState(false);
  const { type, value, color, isComplex } = getTypeAndValue(data);
  
  const handleToggle = (e) => {
    e.stopPropagation();
    if (isComplex) setExpanded(!expanded);
  };

  return (
    <>
      <tr className="hover:bg-[var(--bg-hover)] transition-colors group cursor-pointer" onClick={handleToggle}>
        <td 
          className="px-2 py-1 border-b border-r border-[var(--border-color)] truncate max-w-[300px]" 
          style={{ paddingLeft: `${depth * 16 + 8}px`, color: 'var(--text-primary)' }}
        >
          <div className="flex items-center gap-1">
            <span className="w-4 h-4 inline-flex items-center justify-center shrink-0" style={{ color: 'var(--text-muted)' }}>
              {isComplex ? (expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRightIcon className="w-3 h-3" />) : null}
            </span>
            <span className={`truncate ${isRoot ? 'font-bold' : ''}`} style={{ color: 'var(--accent-blue)' }}>{name}</span>
          </div>
        </td>
        <td className="px-2 py-1 border-b border-r border-[var(--border-color)] truncate max-w-[500px]" style={{ color }}>
          {value}
        </td>
        <td className="px-2 py-1 border-b border-[var(--border-color)] relative" style={{ color: 'var(--text-muted)' }}>
          {type}
          {isRoot && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-[var(--bg-secondary)] px-1 rounded shadow" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => onEdit(data)} className="p-1 rounded text-[var(--accent-blue)] hover:bg-[var(--bg-hover)] cursor-pointer" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
              <button onClick={() => onCopy(data)} className="p-1 rounded text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer" title="Copy"><Copy className="w-3.5 h-3.5" /></button>
              <button onClick={() => onDelete(getDocId(data))} className="p-1 rounded text-[var(--accent-red)] hover:bg-[var(--bg-hover)] cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          )}
        </td>
      </tr>
      {expanded && isComplex && (
        Array.isArray(data) ? (
          data.map((item, idx) => (
            <TreeTableRow key={idx} name={String(idx)} data={item} depth={depth + 1} />
          ))
        ) : (
          Object.entries(data).map(([k, v]) => (
            <TreeTableRow key={k} name={k} data={v} depth={depth + 1} />
          ))
        )
      )}
    </>
  );
}

function TreeTableView({ documents, onEdit, onDelete, onCopy, getDocId }) {
  if (!documents.length) return null;
  return (
    <div className="overflow-auto border rounded bg-[var(--bg-primary)] h-full" style={{ borderColor: 'var(--border-color)' }}>
      <table className="w-full text-left font-mono" style={{ fontSize: '11px', borderCollapse: 'collapse' }}>
        <thead className="sticky top-0 shadow-sm z-10" style={{ background: 'var(--bg-tertiary)' }}>
          <tr>
            <th className="px-2 py-1.5 border-b border-r font-medium" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', width: '30%' }}>Key</th>
            <th className="px-2 py-1.5 border-b border-r font-medium" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', width: '60%' }}>Value</th>
            <th className="px-2 py-1.5 border-b font-medium" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', width: '10%' }}>Type</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc, i) => (
             <TreeTableRow 
               key={getDocId(doc) + i} 
               name={`(${i + 1}) ${doc._id ? (doc._id.$oid ? `ObjectId("${doc._id.$oid}")` : String(doc._id)) : 'Document'}`}
               data={doc}
               isRoot={true}
               depth={0}
               onEdit={onEdit}
               onDelete={onDelete}
               onCopy={onCopy}
               getDocId={getDocId}
             />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Flat Table View component
function TableView({ documents, onEdit, onDelete, onCopy, getDocId }) {
  if (!documents.length) return null;

  // Flatten logic
  const flattenObject = (obj, prefix = '') => {
    return Object.keys(obj).reduce((acc, k) => {
      const pre = prefix.length ? prefix + '.' : '';
      if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k]) && !obj[k].$oid && !obj[k].$date) {
        Object.assign(acc, flattenObject(obj[k], pre + k));
      } else {
        // format values for table display
        let val = obj[k];
        if (typeof val === 'object' && val !== null) {
          if (val.$oid) val = `ObjectId("${val.$oid}")`;
          else if (val.$date) val = val.$date;
          else if (Array.isArray(val)) val = `[Array(${val.length})]`;
          else val = '{Object}';
        } else if (typeof val === 'string') {
          val = `"${val}"`;
        }
        acc[pre + k] = String(val);
      }
      return acc;
    }, {});
  };

  const flatDocs = documents.map(d => ({ _id: getDocId(d), raw: d, flat: flattenObject(d) }));
  
  // Extract all unique keys from all flat documents
  const allKeysSet = new Set();
  flatDocs.forEach(d => Object.keys(d.flat).forEach(k => allKeysSet.add(k)));
  // Put _id first, then others
  const allKeys = Array.from(allKeysSet).sort((a, b) => {
    if (a === '_id') return -1;
    if (b === '_id') return 1;
    return a.localeCompare(b);
  });

  return (
    <div className="overflow-auto border rounded max-h-[100%]" style={{ borderColor: 'var(--border-color)', background: 'var(--bg-secondary)' }}>
      <table className="w-full text-left text-xs border-collapse font-mono">
        <thead className="sticky top-0 shadow-sm z-10" style={{ background: 'var(--bg-tertiary)' }}>
          <tr>
            <th className="px-3 py-2 border-b border-r w-[80px] bg-[var(--bg-tertiary)]" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>Actions</th>
            {allKeys.map(k => (
              <th key={k} className="font-medium px-3 py-2 border-b border-r whitespace-nowrap bg-[var(--bg-tertiary)]" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {flatDocs.map((doc, i) => (
            <tr key={doc._id + i} className="hover:bg-[var(--bg-hover)] transition-colors group">
              <td className="px-3 py-2 border-b border-r align-top" style={{ borderColor: 'var(--border-color)' }}>
                <div className="flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => onEdit(doc.raw)} className="p-0.5 rounded hover:bg-[var(--bg-primary)] text-[var(--accent-blue)]" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onCopy(doc.raw)} className="p-0.5 rounded hover:bg-[var(--bg-primary)] text-[var(--text-secondary)]" title="Copy"><Copy className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onDelete(doc._id)} className="p-0.5 rounded hover:bg-[var(--bg-primary)] text-[var(--accent-red)]" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </td>
              {allKeys.map(k => (
                <td key={k} className="px-3 py-2 border-b border-r align-top truncate max-w-[300px]" style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} title={doc.flat[k]}>
                  {doc.flat[k] !== undefined ? doc.flat[k] : <span className="opacity-30">-</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
