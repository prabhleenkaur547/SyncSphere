import { WebSocketServer, WebSocket } from 'ws';
import url from 'url';
import jwt from 'jsonwebtoken';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync.js';
import * as awarenessProtocol from 'y-protocols/awareness.js';
import * as encoding from 'lib0/encoding.js';
import * as decoding from 'lib0/decoding.js';
import { JWT_SECRET, ROLES, ROLE_HIERARCHY } from '../config/constants.js';
import { store } from '../db/store.js';
import { snapshotService } from '../services/snapshotService.js';
import { pubsub } from '../services/pubsubService.js';
import { logger } from '../utils/logger.js';

const MESSAGE_SYNC = 0;
const MESSAGE_AWARENESS = 1;

class WSSharedDoc extends Y.Doc {
  constructor(name) {
    super({ gc: true });
    this.name = name;
    this.conns = new Map(); // ws -> Set of controlled client IDs
    this.awareness = new awarenessProtocol.Awareness(this);
    this.awareness.setLocalState(null);

    // Awareness change listener -> broadcast to all connections in this room
    const awarenessChangeHandler = ({ added, updated, removed }, origin) => {
      const changedClients = added.concat(updated, removed);
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(this.awareness, changedClients)
      );
      const buff = encoding.toUint8Array(encoder);
      this.conns.forEach((_, conn) => {
        send(this, conn, buff);
      });
    };
    this.awareness.on('update', awarenessChangeHandler);

    // Local Yjs update handler -> persist and broadcast
    this.on('update', (update, origin) => {
      // Broadcast update to peers
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MESSAGE_SYNC);
      syncProtocol.writeUpdate(encoder, update);
      const message = encoding.toUint8Array(encoder);
      this.conns.forEach((_, conn) => {
        if (conn !== origin) {
          send(this, conn, message);
        }
      });

      // Persist to binary storage if this was initiated by a client connection
      if (origin !== 'server-load' && origin !== 'pubsub-sync') {
        snapshotService.persistUpdate(this.name, update).catch((err) => {
          logger.error(`[CollabServer] Failed persisting update for doc ${this.name}`, { error: err.message });
        });

        // Publish to Redis / PubSub layer for cross-instance horizontal scaling
        pubsub.publish(`room:${this.name}`, {
          type: 'yjs-update',
          update: Buffer.from(update).toString('base64'),
        });
      }
    });
  }
}

const docs = new Map(); // documentId -> WSSharedDoc

function send(doc, conn, message) {
  if (conn.readyState !== WebSocket.OPEN) {
    closeConn(doc, conn);
    return;
  }
  try {
    conn.send(message, (err) => {
      if (err != null) closeConn(doc, conn);
    });
  } catch {
    closeConn(doc, conn);
  }
}

function closeConn(doc, conn) {
  if (doc.conns.has(conn)) {
    const controlledIds = doc.conns.get(conn);
    doc.conns.delete(conn);
    awarenessProtocol.removeAwarenessStates(doc.awareness, Array.from(controlledIds), null);
    if (doc.conns.size === 0) {
      // Room empty: perform compaction check
      snapshotService.compactSnapshot(doc.name, 'Room closed auto-snapshot').catch(() => {});
    }
  }
  conn.close();
}

async function getYDoc(docname, gc = true) {
  let doc = docs.get(docname);
  if (!doc) {
    doc = new WSSharedDoc(docname);
    docs.set(docname, doc);

    // Load initial state from storage
    try {
      const { ydoc } = await snapshotService.loadDocumentState(docname);
      const stateUpdate = Y.encodeStateAsUpdate(ydoc);
      if (stateUpdate && stateUpdate.length > 0) {
        Y.applyUpdate(doc, stateUpdate, 'server-load');
      }
      logger.info(`[CollabServer] Loaded Y.Doc state from storage for room ${docname}`);
    } catch (err) {
      logger.error(`[CollabServer] Failed loading doc state for ${docname}`, { error: err.message });
    }

    // Subscribe to cross-instance Redis updates for this room
    pubsub.subscribe(`room:${docname}`, (msg) => {
      if (msg && msg.type === 'yjs-update' && msg.update) {
        const updateBuf = Buffer.from(msg.update, 'base64');
        Y.applyUpdate(doc, new Uint8Array(updateBuf), 'pubsub-sync');
      }
    });
  }
  return doc;
}

export function setupCollabServer(httpServer) {
  const wss = new WebSocketServer({ noServer: true });

  // HTTP Upgrade Handler with JWT verification and authorization check
  httpServer.on('upgrade', async (request, socket, head) => {
    try {
      const parsedUrl = url.parse(request.url, true);
      const pathname = parsedUrl.pathname || '';

      // Match path: /collab/:documentId
      const match = pathname.match(/^\/collab\/([^/]+)$/);
      if (!match) {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      const documentId = match[1];

      // Check document existence in DB
      const document = await store.findById('documents', documentId);
      if (!document) {
        socket.write('HTTP/1.1 404 Document Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      // Extract token from query params or Sec-WebSocket-Protocol
      let token = parsedUrl.query.token;
      if (!token && request.headers['sec-websocket-protocol']) {
        const protocols = request.headers['sec-websocket-protocol'].split(',').map((p) => p.trim());
        token = protocols[0];
      }

      let user = null;
      let effectiveRole = null;

      if (token) {
        try {
          const decoded = jwt.verify(token, JWT_SECRET);
          user = await store.findById('users', decoded.id);
        } catch {
          // Token invalid
        }
      }

      // Check access permission
      if (user) {
        if (document.ownerId === user.id) {
          effectiveRole = ROLES.OWNER;
        } else {
          const perm = document.permissions?.find((p) => p.userId === user.id);
          effectiveRole = perm ? perm.role : (document.isPublic ? document.publicRole : null);
        }
      } else if (document.isPublic) {
        effectiveRole = document.publicRole;
        user = { id: `anon_${Math.random().toString(36).substring(2, 7)}`, name: 'Guest Collaborator' };
      }

      if (!effectiveRole || ROLE_HIERARCHY[effectiveRole] < ROLE_HIERARCHY[ROLES.VIEWER]) {
        logger.warn(`[CollabServer] WS connection rejected: unauthorized access to ${documentId}`);
        socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
        socket.destroy();
        return;
      }

      // Upgrade connection
      wss.handleUpgrade(request, socket, head, (ws) => {
        ws.user = user;
        ws.role = effectiveRole;
        ws.documentId = documentId;
        wss.emit('connection', ws, request);
      });
    } catch (err) {
      logger.error('[CollabServer] Upgrade error', { error: err.message });
      socket.write('HTTP/1.1 500 Internal Server Error\r\n\r\n');
      socket.destroy();
    }
  });

  wss.on('connection', async (conn, req) => {
    const docname = conn.documentId;
    const doc = await getYDoc(docname);
    conn.isAlive = true;
    doc.conns.set(conn, new Set());

    logger.info(`[CollabServer] User '${conn.user?.name || 'Anonymous'}' connected to room '${docname}' [Role: ${conn.role}]`);

    conn.on('pong', () => {
      conn.isAlive = true;
    });

    conn.on('message', (message) => {
      try {
        const encoder = encoding.createEncoder();
        const decoder = decoding.createDecoder(new Uint8Array(message));
        const messageType = decoding.readVarUint(decoder);

        switch (messageType) {
          case MESSAGE_SYNC:
            encoding.writeVarUint(encoder, MESSAGE_SYNC);
            // If user is read-only viewer, ignore write updates
            if (conn.role === ROLES.VIEWER) {
              syncProtocol.readSyncMessage(decoder, encoder, doc, 'read-only-viewer');
            } else {
              syncProtocol.readSyncMessage(decoder, encoder, doc, conn);
            }
            if (encoding.length(encoder) > 1) {
              send(doc, conn, encoding.toUint8Array(encoder));
            }
            break;
          case MESSAGE_AWARENESS: {
            const update = decoding.readVarUint8Array(decoder);
            awarenessProtocol.applyAwarenessUpdate(doc.awareness, update, conn);
            break;
          }
          default:
            break;
        }
      } catch (err) {
        logger.error('[CollabServer] Error processing WS message', { error: err.message });
      }
    });

    conn.on('close', () => {
      logger.info(`[CollabServer] Connection closed for user '${conn.user?.name}' in room '${docname}'`);
      closeConn(doc, conn);
    });

    // Step 1: Send server sync step 1
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MESSAGE_SYNC);
    syncProtocol.writeSyncStep1(encoder, doc);
    send(doc, conn, encoding.toUint8Array(encoder));

    // Send awareness state
    const awarenessStates = doc.awareness.getStates();
    if (awarenessStates.size > 0) {
      const awarenessEncoder = encoding.createEncoder();
      encoding.writeVarUint(awarenessEncoder, MESSAGE_AWARENESS);
      encoding.writeVarUint8Array(
        awarenessEncoder,
        awarenessProtocol.encodeAwarenessUpdate(doc.awareness, Array.from(awarenessStates.keys()))
      );
      send(doc, conn, encoding.toUint8Array(awarenessEncoder));
    }
  });

  // Heartbeat ping interval: detects disconnected clients
  const pingInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(pingInterval);
  });

  return wss;
}
