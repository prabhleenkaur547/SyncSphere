import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  CheckCircle2,
  CornerDownRight,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';

export function CommentsPanel({ documentId, currentUser, pendingAnchor, onClearAnchor, onClose }) {
  const [comments, setComments] = useState([]);
  const [newCommentBody, setNewCommentBody] = useState('');
  const [replyBodies, setReplyBodies] = useState({});
  const [filter, setFilter] = useState('open'); // 'all' | 'open' | 'resolved'
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = async () => {
    try {
      const res = await api.comments.list(documentId);
      setComments(res.comments || []);
    } catch (err) {
      console.error('Failed to load comments', err);
    }
  };

  useEffect(() => {
    if (documentId) {
      fetchComments();
      const interval = setInterval(fetchComments, 5000); // Poll for peer comments
      return () => clearInterval(interval);
    }
  }, [documentId]);

  const handleCreateComment = async (e) => {
    e.preventDefault();
    if (!newCommentBody.trim() || submitting) return;

    try {
      setSubmitting(true);
      await api.comments.create(documentId, {
        body: newCommentBody.trim(),
        anchor: pendingAnchor || null,
      });
      setNewCommentBody('');
      if (onClearAnchor) onClearAnchor();
      await fetchComments();
    } catch (err) {
      alert(`Failed to post comment: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddReply = async (commentId) => {
    const text = replyBodies[commentId];
    if (!text || !text.trim()) return;

    try {
      await api.comments.reply(documentId, commentId, text.trim());
      setReplyBodies((prev) => ({ ...prev, [commentId]: '' }));
      await fetchComments();
    } catch (err) {
      alert(`Failed to post reply: ${err.message}`);
    }
  };

  const handleToggleResolve = async (commentId) => {
    try {
      await api.comments.toggleResolve(documentId, commentId);
      await fetchComments();
    } catch (err) {
      alert(`Failed to update comment: ${err.message}`);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment thread?')) return;
    try {
      await api.comments.delete(documentId, commentId);
      await fetchComments();
    } catch (err) {
      alert(`Failed to delete comment: ${err.message}`);
    }
  };

  const filteredComments = comments.filter((c) => {
    if (filter === 'open') return !c.resolved;
    if (filter === 'resolved') return c.resolved;
    return true;
  });

  return (
    <div className="w-80 md:w-96 h-full flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-xl z-20">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-slate-900 dark:text-brand-50" />
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">Discussions</h3>
          <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded-full font-medium">
            {comments.length}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 p-2 bg-brand-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-xs font-medium">
        <button
          onClick={() => setFilter('open')}
          className={`flex-1 py-1 rounded-md text-center transition ${
            filter === 'open' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-brand-50 shadow-sm' : 'text-slate-500'
          }`}
        >
          Open ({comments.filter((c) => !c.resolved).length})
        </button>
        <button
          onClick={() => setFilter('resolved')}
          className={`flex-1 py-1 rounded-md text-center transition ${
            filter === 'resolved' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-brand-50 shadow-sm' : 'text-slate-500'
          }`}
        >
          Resolved ({comments.filter((c) => c.resolved).length})
        </button>
        <button
          onClick={() => setFilter('all')}
          className={`flex-1 py-1 rounded-md text-center transition ${
            filter === 'all' ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-brand-50 shadow-sm' : 'text-slate-500'
          }`}
        >
          All
        </button>
      </div>

      {/* Anchor highlight alert if triggered from text editor */}
      {pendingAnchor && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/50 flex items-start justify-between text-xs">
          <div>
            <span className="font-semibold text-amber-800 dark:text-amber-200">Commenting on selected text:</span>
            <p className="italic text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
              "{pendingAnchor.text}"
            </p>
          </div>
          <button onClick={onClearAnchor} className="text-amber-700 hover:text-amber-900 ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredComments.length === 0 ? (
          <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-sm">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
            No {filter} comments yet.
          </div>
        ) : (
          filteredComments.map((comment) => (
            <div
              key={comment.id}
              className={`p-3.5 rounded-xl border transition ${
                comment.resolved
                  ? 'bg-brand-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-75'
                  : 'bg-white dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 shadow-sm'
              }`}
            >
              {/* Comment Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded-full text-white text-xs font-semibold flex items-center justify-center"
                    style={{ backgroundColor: comment.userAvatar || '#FFC2D1' }}
                  >
                    {comment.userName?.[0] || 'U'}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {comment.userName}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-1.5">
                      {new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleResolve(comment.id)}
                    className={`p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition ${
                      comment.resolved ? 'text-emerald-600' : 'text-slate-400 hover:text-emerald-600'
                    }`}
                    title={comment.resolved ? 'Re-open thread' : 'Resolve thread'}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteComment(comment.id)}
                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                    title="Delete thread"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Anchor snippet preview */}
              {comment.anchor?.text && (
                <div className="border-l-2 border-brand-400 pl-2 text-xs text-slate-500 italic mb-2 line-clamp-2">
                  "{comment.anchor.text}"
                </div>
              )}

              {/* Comment Body */}
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {comment.body}
              </p>

              {/* Thread Replies */}
              {comment.replies?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-2">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="flex items-start gap-2 text-xs">
                      <div
                        className="w-5 h-5 rounded-full text-white text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5"
                        style={{ backgroundColor: reply.userAvatar || '#0891b2' }}
                      >
                        {reply.userName?.[0] || 'R'}
                      </div>
                      <div className="flex-1 bg-brand-50 dark:bg-slate-900/50 p-2 rounded-lg">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {reply.userName}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(reply.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">{reply.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply Input Box */}
              {!comment.resolved && (
                <div className="mt-2.5 pt-2 flex items-center gap-1.5">
                  <CornerDownRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={replyBodies[comment.id] || ''}
                    onChange={(e) =>
                      setReplyBodies((prev) => ({ ...prev, [comment.id]: e.target.value }))
                    }
                    onKeyDown={(e) => e.key === 'Enter' && handleAddReply(comment.id)}
                    placeholder="Reply to thread..."
                    className="flex-1 text-xs bg-brand-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 outline-none focus:border-brand-500"
                  />
                  <button
                    onClick={() => handleAddReply(comment.id)}
                    className="p-1.5 bg-brand-200 text-slate-900 rounded-lg hover:bg-brand-100 transition"
                  >
                    <Send className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* New Comment Input form */}
      <form onSubmit={handleCreateComment} className="p-3 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newCommentBody}
            onChange={(e) => setNewCommentBody(e.target.value)}
            placeholder="Add a new comment..."
            className="flex-1 text-sm bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-brand-500"
          />
          <button
            type="submit"
            disabled={!newCommentBody.trim() || submitting}
            className="p-2 bg-brand-200 text-slate-900 rounded-xl hover:bg-brand-100 disabled:opacity-50 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
