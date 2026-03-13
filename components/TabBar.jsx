'use client';

import { useState, useRef, useEffect } from 'react';
import { X, Copy, RotateCw, Trash2 } from 'lucide-react';

export default function TabBar({ tabs, activeTabId, onSelectTab, onCloseTab, onCloseAllTabs, onDuplicateTab, onRefreshTab }) {
  const [contextMenu, setContextMenu] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const handleContextMenu = (e, tabId) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, tabId });
  };

  if (!tabs || tabs.length === 0) return null;

  return (
    <div 
      className="flex items-end px-2 pt-2 border-b shrink-0 overflow-x-auto select-none relative"
      style={{ 
        background: 'var(--bg-secondary)', 
        borderColor: 'var(--border-color)' 
      }}
      ref={containerRef}
    >
      <div className="flex gap-1 min-w-max">
        {tabs.map(tab => {
          const isActive = tab.id === activeTabId;
          
          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              onContextMenu={(e) => handleContextMenu(e, tab.id)}
              className="group flex items-center gap-2 px-3 py-1.5 rounded-t-lg transition-colors cursor-pointer text-xs border border-b-0"
              style={{
                background: isActive ? 'var(--bg-primary)' : 'var(--bg-tertiary)',
                borderColor: isActive ? 'var(--border-color)' : 'transparent',
                color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                marginBottom: isActive ? '-1px' : '0',
                paddingBottom: isActive ? '7px' : '6px', // overlap the border
                zIndex: isActive ? 10 : 1,
                position: 'relative',
              }}
              title={tab.tooltip || tab.title}
            >
              {tab.icon && <span className="shrink-0">{tab.icon}</span>}
              <span className="truncate max-w-[150px] font-medium" style={{ 
                color: isActive ? 'var(--accent-green)' : 'inherit' 
              }}>
                {tab.title}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className={`p-0.5 rounded-sm hover:bg-[var(--bg-hover)] cursor-pointer ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-muted)' }}
              >
                <X className="w-3 h-3" />
              </button>
              
              {isActive && (
                <div 
                  className="absolute bottom-[-1px] left-0 right-0 h-[2px]" 
                  style={{ background: 'var(--bg-primary)' }} 
                />
              )}
            </div>
          );
        })}
      </div>

      {contextMenu && (
        <div 
          className="fixed z-50 rounded border shadow-lg py-1 flex flex-col min-w-[150px] text-xs"
          style={{ 
            top: contextMenu.y, 
            left: contextMenu.x,
            background: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            className="px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2"
            onClick={() => { onRefreshTab?.(contextMenu.tabId); setContextMenu(null); }}
          >
            <RotateCw className="w-3.5 h-3.5" /> Refresh Tab (F5)
          </button>
          <button 
            className="px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2"
            onClick={() => { onDuplicateTab?.(contextMenu.tabId); setContextMenu(null); }}
          >
            <Copy className="w-3.5 h-3.5" /> Duplicate Tab
          </button>
          <div className="my-1 border-t" style={{ borderColor: 'var(--border-color)' }}></div>
          <button 
            className="px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2 text-red-400"
            onClick={() => { onCloseTab(contextMenu.tabId); setContextMenu(null); }}
            style={{ color: 'var(--accent-red)' }}
          >
            <X className="w-3.5 h-3.5" /> Close Tab (Ctrl+W)
          </button>
          <button 
            className="px-3 py-1.5 text-left hover:bg-[var(--bg-hover)] flex items-center gap-2 text-red-500"
            onClick={() => { onCloseAllTabs?.(); setContextMenu(null); }}
            style={{ color: 'var(--accent-red)' }}
          >
            <Trash2 className="w-3.5 h-3.5" /> Close All Tabs
          </button>
        </div>
      )}
    </div>
  );
}
