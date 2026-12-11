import { store } from '../db/store.js';
import { createDocumentData } from '../models/index.js';
import { ROLES } from '../config/constants.js';
import { exportService } from '../services/exportService.js';
import { snapshotService } from '../services/snapshotService.js';

export async function listDocuments(req, res, next) {
  try {
    const { type, starred, search, workspaceId } = req.query;
    const userId = req.user.id;

    let docs = await store.find('documents', (d) => {
      // User must be owner, explicit member, or doc is public
      const isOwner = d.ownerId === userId;
      const hasPerm = d.permissions?.some((p) => p.userId === userId);
      const isPub = d.isPublic;
      return isOwner || hasPerm || isPub;
    });

    if (workspaceId) {
      docs = docs.filter((d) => d.workspaceId === workspaceId);
    }
    if (type) {
      docs = docs.filter((d) => d.type === type);
    }
    if (starred !== undefined) {
      docs = docs.filter((d) => Boolean(d.starred) === (starred === 'true'));
    }
    if (search) {
      const q = search.toLowerCase();
      docs = docs.filter((d) => d.title.toLowerCase().includes(q));
    }

    // Attach user's effective role to each document
    const docsWithRole = docs.map((d) => {
      let role = ROLES.VIEWER;
      if (d.ownerId === userId) {
        role = ROLES.OWNER;
      } else {
        const p = d.permissions?.find((perm) => perm.userId === userId);
        role = p ? p.role : (d.isPublic ? d.publicRole : ROLES.VIEWER);
      }
      return { ...d, userRole: role };
    });

    // Sort by latest updated
    docsWithRole.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

    res.status(200).json({
      success: true,
      count: docsWithRole.length,
      documents: docsWithRole,
    });
  } catch (err) {
    next(err);
  }
}

export async function createDocument(req, res, next) {
  try {
    const { title, type, workspaceId } = req.body;
    const userId = req.user.id;

    const docData = createDocumentData({
      workspaceId,
      title: title || (type === 'board' ? 'Untitled Whiteboard' : 'Untitled Document'),
      type,
      ownerId: userId,
    });

    const doc = await store.insert('documents', docData);

    // Create an initial snapshot v1
    await snapshotService.compactSnapshot(doc.id, 'Initial snapshot v1', userId);

    res.status(201).json({
      success: true,
      message: 'Document created successfully',
      document: { ...doc, userRole: ROLES.OWNER },
    });
  } catch (err) {
    next(err);
  }
}

export async function getDocumentById(req, res, next) {
  try {
    // req.document & req.userRole are already attached by authorizeDocumentRole middleware
    const doc = req.document;

    // Fetch snapshot count and comment count
    const snapshots = await store.find('snapshots', (s) => s.documentId === doc.id);
    const comments = await store.find('comments', (c) => c.documentId === doc.id);

    res.status(200).json({
      success: true,
      document: {
        ...doc,
        userRole: req.userRole,
        snapshotCount: snapshots.length,
        commentCount: comments.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateDocument(req, res, next) {
  try {
    const { title, starred, tags } = req.body;
    const documentId = req.params.id;

    const updates = {};
    if (title !== undefined) updates.title = title.trim();
    if (starred !== undefined) updates.starred = Boolean(starred);
    if (tags !== undefined && Array.isArray(tags)) updates.tags = tags;

    const updatedDoc = await store.updateById('documents', documentId, updates);

    res.status(200).json({
      success: true,
      message: 'Document updated successfully',
      document: { ...updatedDoc, userRole: req.userRole },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDocument(req, res, next) {
  try {
    const documentId = req.params.id;

    // Only owner can delete document
    if (req.userRole !== ROLES.OWNER) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Only the document owner can delete this document',
      });
    }

    await store.deleteById('documents', documentId);

    // Clean up related snapshots and comments
    const snapshots = await store.find('snapshots', (s) => s.documentId === documentId);
    for (const s of snapshots) await store.deleteById('snapshots', s.id);

    const comments = await store.find('comments', (c) => c.documentId === documentId);
    for (const c of comments) await store.deleteById('comments', c.id);

    res.status(200).json({
      success: true,
      message: 'Document and associated data permanently deleted',
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePermissions(req, res, next) {
  try {
    const documentId = req.params.id;
    const { email, role, isPublic, publicRole, removeUserId } = req.body;

    if (req.userRole !== ROLES.OWNER) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Only the document owner can modify permissions',
      });
    }

    const doc = req.document;
    let permissions = doc.permissions ? [...doc.permissions] : [];

    // Invite/update user permission by email
    if (email && role) {
      const targetUser = await store.findOne('users', (u) => u.email === email.toLowerCase().trim());
      if (!targetUser) {
        return res.status(404).json({
          success: false,
          error: 'UserNotFound',
          message: `No user found with email address '${email}'`,
        });
      }

      const existingIndex = permissions.findIndex((p) => p.userId === targetUser.id);
      if (existingIndex >= 0) {
        permissions[existingIndex].role = role;
      } else {
        permissions.push({
          userId: targetUser.id,
          userName: targetUser.name,
          userEmail: targetUser.email,
          role,
        });
      }
    }

    // Remove user permission
    if (removeUserId) {
      permissions = permissions.filter((p) => p.userId !== removeUserId);
    }

    const updates = { permissions };
    if (isPublic !== undefined) updates.isPublic = Boolean(isPublic);
    if (publicRole !== undefined) updates.publicRole = publicRole;

    const updatedDoc = await store.updateById('documents', documentId, updates);

    res.status(200).json({
      success: true,
      message: 'Permissions updated successfully',
      permissions: updatedDoc.permissions,
      isPublic: updatedDoc.isPublic,
      publicRole: updatedDoc.publicRole,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportDocument(req, res, next) {
  try {
    const { format = 'markdown' } = req.query;
    await exportService.streamDocumentExport(req.document, format.toLowerCase(), res);
  } catch (err) {
    next(err);
  }
}
