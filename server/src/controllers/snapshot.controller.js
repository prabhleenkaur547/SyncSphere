import { store } from '../db/store.js';
import { snapshotService } from '../services/snapshotService.js';

export async function listSnapshots(req, res, next) {
  try {
    const documentId = req.params.id;
    const snapshots = await store.find('snapshots', (s) => s.documentId === documentId);

    // Sort by version descending (latest first)
    snapshots.sort((a, b) => b.version - a.version);

    res.status(200).json({
      success: true,
      count: snapshots.length,
      snapshots,
    });
  } catch (err) {
    next(err);
  }
}

export async function createSnapshot(req, res, next) {
  try {
    const documentId = req.params.id;
    const { label } = req.body;
    const userName = req.user.name;

    const snapshot = await snapshotService.compactSnapshot(
      documentId,
      label || `Snapshot created by ${userName}`,
      userName
    );

    res.status(201).json({
      success: true,
      message: 'Snapshot created and compacted successfully',
      snapshot,
    });
  } catch (err) {
    next(err);
  }
}

export async function restoreSnapshot(req, res, next) {
  try {
    const documentId = req.params.id;
    const { version } = req.body;

    if (!version) {
      return res.status(400).json({
        success: false,
        error: 'ValidationError',
        message: 'Target version number is required for restore',
      });
    }

    const restoredSnapshot = await snapshotService.restoreSnapshot(
      documentId,
      version,
      req.user.name
    );

    res.status(200).json({
      success: true,
      message: `Document successfully restored to version ${version}`,
      restoredSnapshot,
    });
  } catch (err) {
    next(err);
  }
}
