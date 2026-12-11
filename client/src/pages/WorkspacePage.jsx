import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/Navbar.jsx';
import { DocumentEditor } from '../components/DocumentEditor.jsx';
import { Whiteboard } from '../components/Whiteboard.jsx';
import { CommentsPanel } from '../components/CommentsPanel.jsx';
import { VersionHistory } from '../components/VersionHistory.jsx';
import { ShareModal } from '../components/ShareModal.jsx';
import { ExportModal } from '../components/ExportModal.jsx';
import { useCollabDoc } from '../hooks/useCollabDoc.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export function WorkspacePage({ documentId, onBackToDashboard }) {
  const { user } = useAuth();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals and panels visibility
  const [showShare, setShowShare] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [pendingAnchor, setPendingAnchor] = useState(null);

  // Yjs collaborative document hook
  const { ydoc, provider, status, isSynced, collaborators } = useCollabDoc(
    documentId,
    user
  );

  const fetchDocument = async () => {
    try {
      const res = await api.documents.getById(documentId);
      setDocument(res.document);
    } catch (err) {
      setError(err.message || 'Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (documentId) {
      fetchDocument();
    }
  }, [documentId]);

  const handleTitleChange = async (newTitle) => {
    try {
      await api.documents.update(documentId, { title: newTitle });
      setDocument((prev) => (prev ? { ...prev, title: newTitle } : null));
    } catch (err) {
      console.error('Failed to update title', err);
    }
  };

  const handleAddCommentTrigger = (anchor) => {
    setPendingAnchor(anchor);
    setShowComments(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-50 dark:bg-slate-900 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">Opening workspace room...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-50 dark:bg-slate-900 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 text-center">
          <h2 className="text-lg font-bold text-rose-600 mb-2">Access Denied</h2>
          <p className="text-xs text-slate-500 mb-4">{error}</p>
          <button
            onClick={onBackToDashboard}
            className="px-4 py-2 bg-brand-200 text-slate-900 text-xs font-semibold rounded-xl hover:bg-brand-100 transition"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const canEdit = document?.userRole === 'owner' || document?.userRole === 'editor';

  return (
    <div className="h-screen flex flex-col bg-brand-50 dark:bg-slate-950 overflow-hidden">
      {/* Top Navbar */}
      <Navbar
        document={document}
        onTitleChange={canEdit ? handleTitleChange : undefined}
        status={status}
        isSynced={isSynced}
        collaborators={collaborators}
        onOpenShare={() => setShowShare(true)}
        onOpenExport={() => setShowExport(true)}
        onOpenHistory={() => setShowHistory(true)}
        onOpenComments={() => setShowComments(!showComments)}
        onBackToDashboard={onBackToDashboard}
        commentsCount={document?.commentCount || 0}
      />

      {/* Main Workspace Workspace Canvas / Editor + Side Panels */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Workspace Body */}
        <div className="flex-1 h-full overflow-hidden flex flex-col">
          {document?.type === 'board' ? (
            <Whiteboard
              ydoc={ydoc}
              provider={provider}
              currentUser={user}
              canEdit={canEdit}
            />
          ) : (
            <div className="flex-1 p-4 sm:p-6 overflow-hidden flex justify-center">
              <div className="w-full max-w-5xl h-full flex flex-col">
                <DocumentEditor
                  ydoc={ydoc}
                  provider={provider}
                  currentUser={user}
                  canEdit={canEdit}
                  onAddComment={handleAddCommentTrigger}
                />
              </div>
            </div>
          )}
        </div>

        {/* Side Panel: Discussions & Comments */}
        {showComments && (
          <CommentsPanel
            documentId={documentId}
            currentUser={user}
            pendingAnchor={pendingAnchor}
            onClearAnchor={() => setPendingAnchor(null)}
            onClose={() => setShowComments(false)}
          />
        )}

        {/* Side Panel: Version History Snapshots */}
        {showHistory && (
          <VersionHistory
            documentId={documentId}
            onClose={() => setShowHistory(false)}
            onRestored={fetchDocument}
            canEdit={canEdit}
          />
        )}
      </div>

      {/* Modals */}
      {showShare && (
        <ShareModal
          document={document}
          onClose={() => setShowShare(false)}
          onUpdated={fetchDocument}
        />
      )}

      {showExport && (
        <ExportModal
          document={document}
          onClose={() => setShowExport(false)}
        />
      )}

    </div>
  );
}
