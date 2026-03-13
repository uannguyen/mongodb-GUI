'use client';

import { useState, useCallback, useEffect } from 'react';
import TopBar from '@/components/TopBar';
import Sidebar from '@/components/Sidebar';
import ConnectionManager from '@/components/ConnectionManager';
import DocumentList from '@/components/DocumentList';
import QueryEditor from '@/components/QueryEditor';
import TabBar from '@/components/TabBar';
import Toast from '@/components/Toast';

export default function Home() {
  const [connected, setConnected] = useState(false);
  const [connectionUri, setConnectionUri] = useState('');
  const [showConnectionForm, setShowConnectionForm] = useState(true);
  
  const [tabs, setTabs] = useState([]);
  const [activeTabId, setActiveTabId] = useState(null);
  const [queryEditors, setQueryEditors] = useState({});
  const [refreshKeys, setRefreshKeys] = useState({});
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const handleConnect = async (uri) => {
    try {
      const res = await fetch('/api/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uri }),
      });
      const data = await res.json();
      if (data.success) {
        setConnected(true);
        setConnectionUri(uri);
        setShowConnectionForm(false);
        addToast('Connected to MongoDB successfully!');
      } else {
        addToast(data.error || 'Connection failed', 'error');
      }
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  const handleDisconnect = async () => {
    try {
      await fetch('/api/connect', { method: 'DELETE' });
      setConnected(false);
      setConnectionUri('');
      setTabs([]);
      setActiveTabId(null);
      setQueryEditors({});
      setShowConnectionForm(true);
      addToast('Disconnected from MongoDB');
    } catch (error) {
      addToast(error.message, 'error');
    }
  };

  const handleSelectCollection = (db, col) => {
    const tabId = `${db}.${col}`;
    const existing = tabs.find(t => t.id === tabId);
    if (!existing) {
      setTabs([...tabs, { id: tabId, title: col, db, col }]);
    }
    setActiveTabId(tabId);
  };

  const handleCloseTab = useCallback((tabId) => {
    setTabs(prev => {
      const newTabs = prev.filter(t => t.id !== tabId);
      if (activeTabId === tabId) {
        setActiveTabId(newTabs[newTabs.length - 1]?.id || null);
      }
      return newTabs;
    });
  }, [activeTabId]);

  const handleCloseAllTabs = useCallback(() => {
    setTabs([]);
    setActiveTabId(null);
  }, []);

  const handleDuplicateTab = useCallback((tabId) => {
    const sourceTab = tabs.find(t => t.id === tabId);
    if (!sourceTab) return;
    const newId = `${sourceTab.db}.${sourceTab.col}_${Date.now()}`;
    setTabs(prev => [...prev, { ...sourceTab, id: newId }]);
    setActiveTabId(newId);
  }, [tabs]);

  const handleRefreshTab = useCallback((tabId) => {
    if (!tabId) return;
    setRefreshKeys(prev => ({ ...prev, [tabId]: (prev[tabId] || 0) + 1 }));
  }, []);

  const toggleQueryEditor = () => {
    if (!activeTabId) return;
    setQueryEditors(prev => ({
      ...prev,
      [activeTabId]: !prev[activeTabId]
    }));
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isInputFocused = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable;
      
      // F5 or Ctrl+R (Refresh current tab instead of full page reload)
      if (e.key === 'F5' || (e.ctrlKey && (e.key === 'r' || e.key === 'R'))) {
        e.preventDefault();
        handleRefreshTab(activeTabId);
        return;
      }
      
      // Ctrl+W (Close current tab)
      if (e.ctrlKey && (e.key === 'w' || e.key === 'W')) {
        e.preventDefault();
        if (activeTabId) handleCloseTab(activeTabId);
        return;
      }

      // Tab key to cycle collections (only if not focusing on an input to preserve accessibility)
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.shiftKey && !showConnectionForm && !isInputFocused) {
        if (tabs.length > 1) {
          e.preventDefault();
          const currentIndex = tabs.findIndex(t => t.id === activeTabId);
          const nextIndex = (currentIndex + 1) % tabs.length;
          setActiveTabId(tabs[nextIndex].id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, tabs, showConnectionForm, handleRefreshTab, handleCloseTab]);

  return (
    <div className="flex flex-col h-screen">
      <TopBar
        connected={connected}
        connectionUri={connectionUri}
        onDisconnect={handleDisconnect}
        onReconnect={() => setShowConnectionForm(true)}
        onToggleQuery={toggleQueryEditor}
        showQueryEditor={queryEditors[activeTabId] || false}
      />

      <div className="flex flex-1 overflow-hidden relative">
        {connected && (
          <Sidebar
            onSelectCollection={handleSelectCollection}
            selectedDb={tabs.find(t => t.id === activeTabId)?.db}
            selectedCol={tabs.find(t => t.id === activeTabId)?.col}
            addToast={addToast}
          />
        )}

        <main className="flex-1 flex flex-col overflow-hidden relative" style={{ background: 'var(--bg-primary)' }}>
          {showConnectionForm ? (
            <div className="absolute inset-0 z-50 flex" style={{ background: 'var(--bg-primary)' }}>
              <ConnectionManager 
                initialUri={connectionUri}
                onConnect={handleConnect} 
                onClose={connected ? () => setShowConnectionForm(false) : null}
              />
            </div>
          ) : null}

          {/* TAB BAR MOVED HERE (above collection content) */}
          {tabs.length > 0 && connected && !showConnectionForm && (
            <TabBar 
              tabs={tabs} 
              activeTabId={activeTabId} 
              onSelectTab={setActiveTabId} 
              onCloseTab={handleCloseTab}
              onCloseAllTabs={handleCloseAllTabs}
              onDuplicateTab={handleDuplicateTab}
              onRefreshTab={handleRefreshTab}
            />
          )}

          {tabs.map(tab => {
            const isActive = activeTabId === tab.id;
            return (
              <div 
                key={tab.id} 
                className="flex-1 flex flex-col overflow-hidden" 
                style={{ display: isActive ? 'flex' : 'none' }}
              >
                {queryEditors[tab.id] && (
                  <QueryEditor
                    db={tab.db}
                    col={tab.col}
                    addToast={addToast}
                  />
                )}
                <DocumentList
                  key={refreshKeys[tab.id] || 0}
                  db={tab.db}
                  col={tab.col}
                  addToast={addToast}
                />
              </div>
            );
          })}

          {!showConnectionForm && tabs.length === 0 && connected && (
            <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
              <div className="text-center">
                <svg className="w-16 h-16 mx-auto mb-4 opacity-30" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                </svg>
                <p className="text-lg">Select a collection from the sidebar to start</p>
              </div>
            </div>
          )}
        </main>
      </div>

      <Toast toasts={toasts} />
    </div>
  );
}
