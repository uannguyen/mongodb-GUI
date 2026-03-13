'use client';

import { useState } from 'react';
import { X, Save } from 'lucide-react';

export default function DocumentEditor({ document, isNew = false, onSave, onClose }) {
  const [jsonText, setJsonText] = useState(
    isNew ? '{\n  \n}' : JSON.stringify(document, null, 2)
  );
  const [error, setError] = useState('');

  const handleSave = () => {
    try {
      const parsed = JSON.parse(jsonText);
      setError('');
      onSave(parsed);
    } catch (e) {
      setError(`Invalid JSON: ${e.message}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const value = e.target.value;
      setJsonText(value.substring(0, start) + '  ' + value.substring(end));
      setTimeout(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      }, 0);
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="w-full max-w-2xl mx-4 rounded-lg border animate-slide-in"
        style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <h3 className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            {isNew ? 'Add Document' : 'Edit Document'}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Editor */}
        <div className="p-4">
          <textarea
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full h-96 px-4 py-3 rounded text-sm font-mono outline-none resize-none leading-6"
            style={{
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              border: `1px solid ${error ? 'var(--accent-red)' : 'var(--border-color)'}`,
            }}
            spellCheck={false}
            id="document-editor-textarea"
            autoFocus
          />

          {error && (
            <p className="mt-2 text-xs" style={{ color: 'var(--accent-red)' }}>{error}</p>
          )}

          <div className="flex items-center justify-between mt-3">
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Ctrl+S to save • Tab for indent
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="px-3 py-1.5 rounded text-xs cursor-pointer hover:opacity-80"
                style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs cursor-pointer hover:opacity-80"
                style={{ background: 'var(--accent-green)', color: '#1e1e1e', fontWeight: 500 }}
                id="save-doc-button"
              >
                <Save className="w-3 h-3" />
                {isNew ? 'Insert' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
