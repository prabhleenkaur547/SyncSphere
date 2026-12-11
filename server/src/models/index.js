import { ROLES, DOC_TYPES } from '../config/constants.js';

export function createUserData({ name, email, passwordHash, role = 'member' }) {
  const avatarColors = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777'];
  const randomColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];
  return {
    name,
    email: email.toLowerCase().trim(),
    passwordHash,
    role,
    avatarColor: randomColor,
  };
}

export function createWorkspaceData({ name, ownerId }) {
  return {
    name: name.trim(),
    ownerId,
    memberIds: [ownerId],
    folders: ['General', 'Sprint Planning', 'Whiteboards', 'Archives'],
  };
}

export function createDocumentData({ workspaceId, title, type = DOC_TYPES.DOC, ownerId, permissions = [] }) {
  return {
    workspaceId: workspaceId || 'default-workspace',
    title: (title || 'Untitled Document').trim(),
    type: type === DOC_TYPES.BOARD ? DOC_TYPES.BOARD : DOC_TYPES.DOC,
    ownerId,
    permissions: permissions.length > 0 ? permissions : [{ userId: ownerId, role: ROLES.OWNER }],
    isPublic: false,
    publicRole: ROLES.VIEWER,
    starred: false,
    tags: [],
    version: 1,
  };
}

export function createCommentData({ documentId, anchor, threadId, userId, userName, userAvatar, body }) {
  return {
    documentId,
    anchor: anchor || null,
    threadId: threadId || `thread_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    userId,
    userName,
    userAvatar: userAvatar || '',
    body: body.trim(),
    resolved: false,
    replies: [],
  };
}

export function createSnapshotData({ documentId, version, label, binaryFile, byteLength, createdBy }) {
  return {
    documentId,
    version: Number(version) || 1,
    label: (label || `Snapshot v${version}`).trim(),
    binaryFile,
    byteLength: Number(byteLength) || 0,
    createdBy: createdBy || 'system',
  };
}
