import * as Y from 'yjs';
import { store } from '../db/store.js';
import { createSnapshotData } from '../models/index.js';
import { logger } from '../utils/logger.js';
import { eventBus } from '../utils/eventBus.js';
import { SYNC_EVENTS, MAX_UPDATES_BEFORE_SNAPSHOT } from '../config/constants.js';

class SnapshotService {
  /**
   * Persists an incremental binary update from a WebSocket client
   */
  async persistUpdate(documentId, updateBuffer) {
    const uint8 = new Uint8Array(updateBuffer);
    const filename = `upd_${documentId}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.bin`;
    await store.saveBinary(filename, uint8);

    const updateRecord = await store.insert('docUpdates', {
      documentId,
      binaryFile: filename,
      byteLength: uint8.length,
      createdAt: new Date().toISOString(),
    });

    eventBus.emitSafe(SYNC_EVENTS.DOC_UPDATED, { documentId, byteLength: uint8.length });

    // Check if auto-compaction threshold is reached
    const count = (await store.find('docUpdates', (u) => u.documentId === documentId)).length;
    if (count >= MAX_UPDATES_BEFORE_SNAPSHOT) {
      logger.info(`[SnapshotService] Compaction triggered for ${documentId} (${count} updates)`);
      this.compactSnapshot(documentId, 'Auto-compact snapshot').catch((err) => {
        logger.error('[SnapshotService] Auto-compaction failed', { error: err.message });
      });
    }

    return updateRecord;
  }

  /**
   * Loads the latest compacted snapshot and all pending incremental updates,
   * merging them into a unified Y.Doc state buffer
   */
  async loadDocumentState(documentId) {
    const ydoc = new Y.Doc();

    // 1. Find latest snapshot
    const snapshots = await store.find('snapshots', (s) => s.documentId === documentId);
    snapshots.sort((a, b) => b.version - a.version);
    const latestSnapshot = snapshots[0];

    if (latestSnapshot && latestSnapshot.binaryFile) {
      const snapshotBuf = await store.readBinary(latestSnapshot.binaryFile);
      if (snapshotBuf) {
        Y.applyUpdate(ydoc, new Uint8Array(snapshotBuf));
      }
    }

    // 2. Apply all incremental updates created after the snapshot
    const updates = await store.find('docUpdates', (u) => {
      if (u.documentId !== documentId) return false;
      if (!latestSnapshot) return true;
      return new Date(u.createdAt) > new Date(latestSnapshot.createdAt);
    });

    for (const upd of updates) {
      const updBuf = await store.readBinary(upd.binaryFile);
      if (updBuf) {
        Y.applyUpdate(ydoc, new Uint8Array(updBuf));
      }
    }

    return {
      ydoc,
      stateVector: Y.encodeStateVector(ydoc),
      fullUpdate: Y.encodeStateAsUpdate(ydoc),
      latestSnapshotVersion: latestSnapshot ? latestSnapshot.version : 0,
    };
  }

  /**
   * Compacts all accumulated updates into a single snapshot and prunes old updates
   */
  async compactSnapshot(documentId, label = 'Manual Snapshot', createdBy = 'system') {
    const { latestSnapshotVersion, fullUpdate } = await this.loadDocumentState(documentId);

    const newVersion = latestSnapshotVersion + 1;
    const filename = `snap_${documentId}_v${newVersion}_${Date.now()}.bin`;
    await store.saveBinary(filename, fullUpdate);

    const snapshot = await store.insert(
      'snapshots',
      createSnapshotData({
        documentId,
        version: newVersion,
        label,
        binaryFile: filename,
        byteLength: fullUpdate.length,
        createdBy,
      })
    );

    // Prune incremental updates that occurred before this snapshot
    const oldUpdates = await store.find('docUpdates', (u) => u.documentId === documentId);
    for (const oldUpd of oldUpdates) {
      await store.deleteById('docUpdates', oldUpd.id);
    }

    // Update document version counter
    await store.updateById('documents', documentId, { version: newVersion });

    eventBus.emitSafe(SYNC_EVENTS.SNAPSHOT_CREATED, { documentId, version: newVersion, label });
    logger.info(`[SnapshotService] Successfully compacted snapshot v${newVersion} for document ${documentId}`);

    return snapshot;
  }

  /**
   * Restores document to a target snapshot version
   */
  async restoreSnapshot(documentId, targetVersion, restoredBy = 'user') {
    const snapshot = await store.findOne(
      'snapshots',
      (s) => s.documentId === documentId && Number(s.version) === Number(targetVersion)
    );

    if (!snapshot) {
      throw new Error(`Snapshot v${targetVersion} not found for document ${documentId}`);
    }

    const snapshotBuf = await store.readBinary(snapshot.binaryFile);
    if (!snapshotBuf) {
      throw new Error(`Binary snapshot data missing on disk`);
    }

    // Create a new snapshot marked as restored
    const snapshots = await store.find('snapshots', (s) => s.documentId === documentId);
    const maxVersion = snapshots.reduce((max, s) => Math.max(max, s.version), 0);
    const restoredVersion = maxVersion + 1;

    const filename = `snap_${documentId}_v${restoredVersion}_restored_from_v${targetVersion}.bin`;
    await store.saveBinary(filename, snapshotBuf);

    const newSnapshot = await store.insert(
      'snapshots',
      createSnapshotData({
        documentId,
        version: restoredVersion,
        label: `Restored to v${targetVersion} (from ${snapshot.label})`,
        binaryFile: filename,
        byteLength: snapshotBuf.length,
        createdBy: restoredBy,
      })
    );

    // Clear incremental updates so clients sync clean restored state
    const updates = await store.find('docUpdates', (u) => u.documentId === documentId);
    for (const u of updates) {
      await store.deleteById('docUpdates', u.id);
    }

    await store.updateById('documents', documentId, { version: restoredVersion });

    logger.info(`[SnapshotService] Document ${documentId} restored to v${targetVersion} as v${restoredVersion}`);
    return newSnapshot;
  }
}

export const snapshotService = new SnapshotService();
