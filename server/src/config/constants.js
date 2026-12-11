export const ROLES = {
  OWNER: 'owner',
  EDITOR: 'editor',
  COMMENTER: 'commenter',
  VIEWER: 'viewer',
};

export const ROLE_HIERARCHY = {
  [ROLES.OWNER]: 4,
  [ROLES.EDITOR]: 3,
  [ROLES.COMMENTER]: 2,
  [ROLES.VIEWER]: 1,
};

export const DOC_TYPES = {
  DOC: 'doc',
  BOARD: 'board',
};

export const SYNC_EVENTS = {
  DOC_UPDATED: 'doc:updated',
  SNAPSHOT_CREATED: 'snapshot:created',
  USER_JOINED: 'user:joined',
  USER_LEFT: 'user:left',
  COMMENT_ADDED: 'comment:added',
};

export const DEFAULT_PORT = process.env.PORT || 4000;
export const JWT_SECRET = process.env.JWT_SECRET || 'antigravity-collaborative-secret-key-2026';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
export const SNAPSHOT_INTERVAL_MS = 60 * 1000; // 1 minute auto-compaction check
export const MAX_UPDATES_BEFORE_SNAPSHOT = 50; // Compact when 50 incremental updates accumulate
