'use client';

import { useState, useRef } from 'react';
import { Download, Upload, X, FileJson, FileSpreadsheet } from 'lucide-react';

export default function ExportImport({ mode, db, col, addToast, onClose }) {
  const [format, setFormat] = useState('json');
  const [importData, setImportData] = useState(null);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleExport = async () => {
    try {
      const res = await fetch(
        `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/export?format=${format}`
      );
      if (!res.ok) throw new Error('Export failed');
      
      const blob = await res.blob();
      
      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: `${col}.${format}`,
            types: [{
              description: format === 'json' ? 'JSON File' : 'CSV File',
              accept: format === 'json' ? { 'application/json': ['.json'] } : { 'text/csv': ['.csv'] },
            }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          addToast(`Export saved successfully!`);
          onClose();
          return;
        } catch (err) {
          if (err.name === 'AbortError') return; // User cancelled
          console.warn('File System Access API failed, falling back to download:', err);
        }
      }

      // Fallback
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${col}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      addToast(`Exported ${col}.${format}`);
      onClose();
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target.result;
        let data;
        if (file.name.endsWith('.csv')) {
          data = csvToJson(text);
        } else {
          data = JSON.parse(text);
          if (!Array.isArray(data)) data = [data];
        }
        setImportData(data);
        setPreview(`${data.length} document(s) ready to import`);
      } catch (err) {
        addToast(`Failed to parse file: ${err.message}`, 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!importData) return;
    setImporting(true);
    try {
      const res = await fetch(
        `/api/databases/${encodeURIComponent(db)}/collections/${encodeURIComponent(col)}/import`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ documents: importData, mode: 'insert' }),
        }
      );
      const data = await res.json();
      if (data.success) {
        addToast(`Imported ${data.insertedCount} document(s)`);
        onClose();
      } else {
        addToast(data.error, 'error');
      }
    } catch (error) {
      addToast(error.message, 'error');
    }
    setImporting(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="w-full max-w-md mx-4 rounded-lg border animate-slide-in"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2">
            {mode === 'export' ? (
              <Download className="w-4 h-4" style={{ color: 'var(--accent-green)' }} />
            ) : (
              <Upload className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} />
            )}
            <h3 className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              {mode === 'export' ? 'Export Collection' : 'Import Data'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:opacity-80 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-2 px-3 py-2 rounded" style={{ background: 'var(--bg-tertiary)' }}>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Collection:</span>
            <span className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{db}.{col}</span>
          </div>

          {mode === 'export' ? (
            <>
              <div>
                <label className="text-xs block mb-2" style={{ color: 'var(--text-secondary)' }}>Format</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFormat('json')}
                    className={`flex items-center gap-2 px-3 py-2 rounded text-xs flex-1 cursor-pointer transition-colors`}
                    style={{
                      background: format === 'json' ? 'var(--bg-active)' : 'var(--bg-tertiary)',
                      color: 'var(--text-primary)',
                      border: `1px solid ${format === 'json' ? 'var(--accent-blue)' : 'var(--border-color)'}`,
                    }}
                  >
                    <FileJson className="w-4 h-4" style={{ color: 'var(--accent-yellow)' }} />
                    JSON
                  </button>
                  <button
                    onClick={() => setFormat('csv')}
                    className={`flex items-center gap-2 px-3 py-2 rounded text-xs flex-1 cursor-pointer transition-colors`}
                    style={{
                      background: format === 'csv' ? 'var(--bg-active)' : 'var(--bg-tertiary)',
                      color: 'var(--text-primary)',
                      border: `1px solid ${format === 'csv' ? 'var(--accent-blue)' : 'var(--border-color)'}`,
                    }}
                  >
                    <FileSpreadsheet className="w-4 h-4" style={{ color: 'var(--accent-green)' }} />
                    CSV
                  </button>
                </div>
              </div>
              <button
                onClick={handleExport}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-medium cursor-pointer hover:opacity-80"
                style={{ background: 'var(--accent-green)', color: '#1e1e1e' }}
                id="export-confirm-button"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
            </>
          ) : (
            <>
              <div
                className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors"
                style={{ borderColor: 'var(--border-color)' }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--text-muted)' }} />
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Click to select a JSON or CSV file
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {preview && (
                <div className="px-3 py-2 rounded text-xs" style={{ background: 'rgba(78, 201, 176, 0.1)', color: 'var(--accent-green)' }}>
                  {preview}
                </div>
              )}

              <button
                onClick={handleImport}
                disabled={!importData || importing}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-medium cursor-pointer hover:opacity-80 disabled:opacity-40"
                style={{ background: 'var(--accent-blue)', color: '#fff' }}
                id="import-confirm-button"
              >
                <Upload className="w-4 h-4" />
                {importing ? 'Importing...' : 'Import'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function csvToJson(csvText) {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    const obj = {};
    headers.forEach((header, i) => {
      let val = values[i];
      // Try to parse numbers and booleans
      if (val === 'true') val = true;
      else if (val === 'false') val = false;
      else if (val !== '' && !isNaN(Number(val))) val = Number(val);
      obj[header] = val;
    });
    return obj;
  });
}
