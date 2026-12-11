import { useEffect, useState, useRef } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { IndexeddbPersistence } from 'y-indexeddb';
import { getStoredToken } from '../services/api.js';

export function useCollabDoc(documentId, currentUser) {
  const [status, setStatus] = useState('connecting'); // 'connecting' | 'connected' | 'disconnected'
  const [isSynced, setIsSynced] = useState(false);
  const [collaborators, setCollaborators] = useState([]);
  const [ydoc, setYdoc] = useState(null);
  const [provider, setProvider] = useState(null);

  const docRef = useRef(null);
  const providerRef = useRef(null);
  const indexeddbRef = useRef(null);

  useEffect(() => {
    if (!documentId) return;

    // 1. Initialize Y.Doc
    const doc = new Y.Doc();
    docRef.current = doc;
    setYdoc(doc);

    // 2. Initialize Offline-First IndexedDB persistence
    const indexeddbProvider = new IndexeddbPersistence(`syncsphere-doc-${documentId}`, doc);
    indexeddbRef.current = indexeddbProvider;

    indexeddbProvider.on('synced', () => {
      console.log(`[IndexedDB] Local offline cache loaded for document: ${documentId}`);
      setIsSynced(true);
    });

    // 3. Connect to WebSocket Sync Server
    const token = getStoredToken();
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.port === '3000' ? `${window.location.hostname}:4000` : window.location.host;
    const wsUrl = `${protocol}//${host}/collab`;

    // y-websocket provider with token in params
    const wsProvider = new WebsocketProvider(
      wsUrl,
      documentId,
      doc,
      {
        params: { token: token || '' },
        connect: true,
        maxBackoffTime: 5000,
      }
    );
    providerRef.current = wsProvider;
    setProvider(wsProvider);

    // Connection status listener
    wsProvider.on('status', (event) => {
      setStatus(event.status); // 'connecting' | 'connected' | 'disconnected'
    });

    wsProvider.on('sync', (isSyncedState) => {
      setIsSynced(isSyncedState);
    });

    // 4. Awareness protocol: set local user presence state (cursor, color, name, avatar)
    const awareness = wsProvider.awareness;
    if (currentUser) {
      awareness.setLocalStateField('user', {
        id: currentUser.id,
        name: currentUser.name,
        color: currentUser.avatarColor || '#FFC2D1',
        role: currentUser.role,
      });
    }

    // Remote presence updates listener
    const handleAwarenessChange = () => {
      const states = awareness.getStates();
      const activeUsers = [];
      states.forEach((state, clientID) => {
        if (state.user) {
          activeUsers.push({
            clientID,
            ...state.user,
            cursor: state.cursor || null,
          });
        }
      });
      setCollaborators(activeUsers);
    };

    awareness.on('change', handleAwarenessChange);

    // Cleanup on unmount or doc switch
    return () => {
      awareness.off('change', handleAwarenessChange);
      wsProvider.disconnect();
      wsProvider.destroy();
      indexeddbProvider.destroy();
      doc.destroy();
    };
  }, [documentId, currentUser?.id]);

  return {
    ydoc,
    provider,
    status,
    isSynced,
    collaborators,
  };
}
