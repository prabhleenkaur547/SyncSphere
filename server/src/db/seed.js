import bcrypt from 'bcryptjs';
import * as Y from 'yjs';
import { store } from './store.js';
import { snapshotService } from '../services/snapshotService.js';
import { createUserData, createWorkspaceData, createDocumentData, createCommentData } from '../models/index.js';
import { logger } from '../utils/logger.js';

export async function seedDemoData() {
  const kiranEmail = 'kiran@collab.test';
  const prabhleenEmail = 'prabhleen@collab.test';
  const editorAccounts = [
    { name: 'Hoor', email: 'hoor@collab.test' },
    { name: 'Himanshi', email: 'himanshi@collab.test' },
  ];

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('Password123!', salt);

  // Check and migrate existing users if any
  let kiran = await store.findOne('users', (u) => u.email === kiranEmail || u.email === 'alice@collab.test');
  let prabhleen = await store.findOne('users', (u) => u.email === prabhleenEmail || u.email === 'bob@collab.test');

  if (!kiran) {
    kiran = await store.insert(
      'users',
      createUserData({
        name: 'Kiran',
        email: kiranEmail,
        passwordHash,
        role: 'owner',
      })
    );
    logger.info('[Seed] Created default user Kiran (Owner)');
  } else {
    kiran = await store.updateById('users', kiran.id, {
      name: 'Kiran',
      email: kiranEmail,
      role: 'owner',
    });
  }

  if (!prabhleen) {
    prabhleen = await store.insert(
      'users',
      createUserData({
        name: 'Prabhleen',
        email: prabhleenEmail,
        passwordHash,
        role: 'member',
      })
    );
    logger.info('[Seed] Created default user Prabhleen (Editor)');
  } else {
    prabhleen = await store.updateById('users', prabhleen.id, {
      name: 'Prabhleen',
      email: prabhleenEmail,
      role: 'member',
    });
  }

  const editorUsers = [];
  for (const account of editorAccounts) {
    let editor = await store.findOne('users', (u) => u.email === account.email);
    if (!editor) {
      editor = await store.insert(
        'users',
        createUserData({ ...account, passwordHash, role: 'member' })
      );
      logger.info(`[Seed] Created default user ${account.name} (Editor)`);
    } else {
      editor = await store.updateById('users', editor.id, {
        ...account,
        passwordHash,
        role: 'member',
      });
    }
    editorUsers.push(editor);
  }

  const ensureEditorPermissions = async (doc) => {
    const permissions = [...(doc.permissions || [])];
    let changed = false;

    for (const editor of editorUsers) {
      const permission = {
        userId: editor.id,
        role: 'editor',
        userName: editor.name,
        userEmail: editor.email,
      };
      const permissionIndex = permissions.findIndex((entry) => entry.userId === editor.id);

      if (permissionIndex === -1) {
        permissions.push(permission);
        changed = true;
      } else if (
        permissions[permissionIndex].role !== permission.role ||
        permissions[permissionIndex].userName !== permission.userName ||
        permissions[permissionIndex].userEmail !== permission.userEmail
      ) {
        permissions[permissionIndex] = { ...permissions[permissionIndex], ...permission };
        changed = true;
      }
    }

    return changed ? store.updateById('documents', doc.id, { permissions }) : doc;
  };

  // Ensure workspace
  let workspace = await store.findOne('workspaces', (w) => w.ownerId === kiran.id);
  if (!workspace) {
    workspace = await store.insert(
      'workspaces',
      createWorkspaceData({ name: "Kiran's Workspace", ownerId: kiran.id })
    );
  } else {
    await store.updateById('workspaces', workspace.id, { name: "Kiran's Workspace" });
  }

  // Update existing document permissions for Kiran & Prabhleen
  const existingDocs = await store.find('documents', () => true);
  for (const doc of existingDocs) {
    let updatedPerms = doc.permissions ? [...doc.permissions] : [];
    updatedPerms = updatedPerms.map((p) => {
      if (p.userId === kiran.id || p.userEmail === 'alice@collab.test' || p.userEmail === kiranEmail) {
        return { ...p, userId: kiran.id, userName: 'Kiran', userEmail: kiranEmail, role: 'owner' };
      }
      if (p.userId === prabhleen.id || p.userEmail === 'bob@collab.test' || p.userEmail === prabhleenEmail) {
        return { ...p, userId: prabhleen.id, userName: 'Prabhleen', userEmail: prabhleenEmail, role: 'editor' };
      }
      return p;
    });
    await store.updateById('documents', doc.id, {
      ownerId: doc.ownerId === kiran.id || doc.ownerId ? kiran.id : doc.ownerId,
      permissions: updatedPerms,
    });
  }

  // Ensure sample collaborative Doc exists
  let sampleDoc = await store.findOne('documents', (d) => d.title === '🚀 Project 19 Overview & Architecture');
  if (!sampleDoc) {
    sampleDoc = await store.insert(
      'documents',
      createDocumentData({
        workspaceId: workspace.id,
        title: '🚀 Project 19 Overview & Architecture',
        type: 'doc',
        ownerId: kiran.id,
        permissions: [
          { userId: kiran.id, role: 'owner', userName: kiran.name, userEmail: kiran.email },
          { userId: prabhleen.id, role: 'editor', userName: prabhleen.name, userEmail: prabhleen.email },
        ],
      })
    );

    // Seed initial Yjs text content for the doc
    const ydoc = new Y.Doc();
    const fragment = ydoc.getXmlFragment('default');
    const titleNode = new Y.XmlElement('h1');
    titleNode.insert(0, [new Y.XmlText('Welcome to Real-Time Collaborative Workspace!')]);
    const p1 = new Y.XmlElement('p');
    p1.insert(0, [new Y.XmlText('This document is synchronized in real time using Conflict-Free Replicated Data Types (Yjs CRDTs).')]);
    const p2 = new Y.XmlElement('p');
    p2.insert(0, [new Y.XmlText('Try opening this same document in two browser tabs or incognito mode to see remote cursors, selections, and live edits converge identically without data loss!')]);
    fragment.insert(0, [titleNode, p1, p2]);

    const stateUpdate = Y.encodeStateAsUpdate(ydoc);
    await snapshotService.persistUpdate(sampleDoc.id, stateUpdate);
    await snapshotService.compactSnapshot(sampleDoc.id, 'Initial seed content snapshot', kiran.name);

    // Seed sample comment thread
    await store.insert(
      'comments',
      createCommentData({
        documentId: sampleDoc.id,
        userId: prabhleen.id,
        userName: prabhleen.name,
        userAvatar: prabhleen.avatarColor,
        body: 'The real-time CRDT sync protocol converges smoothly without any lost updates!',
      })
    );
  }
  sampleDoc = await ensureEditorPermissions(sampleDoc);

  // Ensure sample collaborative Whiteboard exists
  let sampleBoard = await store.findOne('documents', (d) => d.title === '🎨 System Flow & Microservices Diagram');
  if (!sampleBoard) {
    sampleBoard = await store.insert(
      'documents',
      createDocumentData({
        workspaceId: workspace.id,
        title: '🎨 System Flow & Microservices Diagram',
        type: 'board',
        ownerId: kiran.id,
        permissions: [
          { userId: kiran.id, role: 'owner', userName: kiran.name, userEmail: kiran.email },
          { userId: prabhleen.id, role: 'editor', userName: prabhleen.name, userEmail: prabhleen.email },
        ],
      })
    );

    // Seed initial Whiteboard elements (Sticky Note + Rectangles)
    const ydoc = new Y.Doc();
    const yElements = ydoc.getArray('whiteboard-elements');
    yElements.push([
      {
        id: 'seed_note_1',
        type: 'note',
        x: 100,
        y: 80,
        width: 180,
        height: 160,
        color: '#fef08a',
        text: '💡 Whiteboard Canvas\n- Multi-user drawing\n- Live remote pointers\n- Offline-first caching',
      },
      {
        id: 'seed_rect_1',
        type: 'rect',
        start: { x: 340, y: 80 },
        end: { x: 520, y: 180 },
        color: '#4f46e5',
        strokeWidth: 3,
      },
      {
        id: 'seed_arrow_1',
        type: 'arrow',
        start: { x: 530, y: 130 },
        end: { x: 620, y: 130 },
        color: '#059669',
        strokeWidth: 3,
      },
      {
        id: 'seed_rect_2',
        type: 'rect',
        start: { x: 630, y: 80 },
        end: { x: 810, y: 180 },
        color: '#059669',
        strokeWidth: 3,
      },
      {
        id: 'seed_text_1',
        type: 'text',
        x: 360,
        y: 120,
        color: '#4f46e5',
        text: 'Client (TipTap / Canvas)',
      },
      {
        id: 'seed_text_2',
        type: 'text',
        x: 650,
        y: 120,
        color: '#059669',
        text: 'WebSocket Sync Server',
      },
    ]);

    const stateUpdate = Y.encodeStateAsUpdate(ydoc);
    await snapshotService.persistUpdate(sampleBoard.id, stateUpdate);
    await snapshotService.compactSnapshot(sampleBoard.id, 'Initial whiteboard diagram snapshot', kiran.name);
  }
  sampleBoard = await ensureEditorPermissions(sampleBoard);

  logger.info('[Seed] Demo data verification complete.');
}
