import React, { useState, useEffect } from 'react';
import { History, Plus, RotateCcw, X, Clock, User, HardDrive } from 'lucide-react';
import { api } from '../services/api.js';

export function VersionHistory({ documentId, onClose, onRestored, canEdit = true }) {
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newLabel, setNewLabel] = useState('');
  const [creating, setCreating] = useState(false);
  const [restoringVersion, setRestoringVersion] = useState(null);

  const fetchSnapshots = async () => {
    try {
      setLoading(true);
      const res = await api.snapshots.list(documentId);
      setSnapshots(res.snapshots || []);
    } catch (err) {
      console.error('Failed to load snapshots', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (documentId) {
      fetchSnapshots();
    }
  }, [documentId]);

  const handleCreateSnapshot = async (e) => {
    e.preventDefault();
    if (creating) return;

    try {
      setCreating(true);
      await api.snapshots.create(documentId, newLabel.trim() || undefined);
      setNewLabel('');
      await fetchSnapshots();
    } catch (err) {
      alert(`Failed to create snapshot: ${err.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleRestore = async (version) => {
    if (!window.confirm(`Are you sure you want to rollback this document to snapshot version ${version}? Current unsaved edits will be preserved as a new version.`)) {
      return;
    }

    try {
      setRestoringVersion(version);
      await api.documents.restore(documentId, version);
      alert(`Successfully restored document to version ${version}!`);
      await fetchSnapshots();
      if (onRestored) onRestored();
    } catch (err) {
      alert(`Failed to restore snapshot: ${err.message}`);
    } finally {
      setRestoringVersion(null);
    }
  };

  return (
    <div className="w-80 md:w-96 h-full flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-xl z-20">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-slate-900 dark:text-brand-50" />
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Version History</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Create Snapshot Form */}
      {canEdit && (
        <form onSubmit={handleCreateSnapshot} className="p-3 bg-brand-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
            Capture Named Snapshot (Compaction)
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g., Sprint review ready"
              className="flex-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={creating}
              className="flex items-center gap-1 px-3 py-1.5 bg-brand-200 text-slate-900 text-xs font-medium rounded-lg hover:bg-brand-100 transition disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </form>
      )}

      {/* Snapshot Timeline */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading version history...
          </div>
        ) : snapshots.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            No snapshots captured yet.
          </div>
        ) : (
          snapshots.map((snap, idx) => (
            <div
              key={snap.id || snap.version}
              className="relative pl-6 pb-2 before:absolute before:left-2 before:top-2 before:bottom-0 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700 last:before:hidden"
            >
              {/* Dot */}
              <div className="absolute left-0.5 top-1.5 w-3.5 h-3.5 rounded-full border-2 border-brand-500 bg-white dark:bg-slate-900" />

              <div className="p-3 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-900 dark:text-brand-50 bg-brand-50 dark:bg-slate-700/50 px-2 py-0.5 rounded-md">
                    v{snap.version}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(snap.createdAt).toLocaleDateString()} {new Date(snap.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                  {snap.label}
                </h4>

                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-500">
                  <div className="flex items-center gap-1">
                    <User className="w-3 h-3 text-slate-400" />
                    <span>{snap.createdBy || 'System'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <HardDrive className="w-3 h-3 text-slate-400" />
                    <span>{(snap.byteLength || 0)} bytes</span>
                  </div>
                </div>

                {/* Restore Button */}
                {canEdit && (
                  <button
                    onClick={() => handleRestore(snap.version)}
                    disabled={restoringVersion === snap.version}
                    className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1 px-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-brand-50 hover:text-slate-900 dark:hover:bg-slate-700/50 dark:hover:text-slate-900 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{restoringVersion === snap.version ? 'Restoring...' : `Restore v${snap.version}`}</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
