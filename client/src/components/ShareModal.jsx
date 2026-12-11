import React, { useState } from 'react';
import {
  Share2,
  X,
  Globe,
  Lock,
  Copy,
  Check,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api.js';

export function ShareModal({ document, onClose, onUpdated }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [isPublic, setIsPublic] = useState(document?.isPublic || false);
  const [publicRole, setPublicRole] = useState(document?.publicRole || 'viewer');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const shareLink = window.location.href;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInviteUser = async (e) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    try {
      setSubmitting(true);
      await api.documents.updatePermissions(document.id, {
        email: email.trim(),
        role,
      });
      setEmail('');
      alert(`Permission granted to ${email} as ${role}!`);
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(`Failed to grant permission: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveUser = async (userId) => {
    if (!window.confirm('Remove this user access?')) return;
    try {
      await api.documents.updatePermissions(document.id, {
        removeUserId: userId,
      });
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(`Failed to remove user: ${err.message}`);
    }
  };

  const handleTogglePublic = async (newPublic) => {
    setIsPublic(newPublic);
    try {
      await api.documents.updatePermissions(document.id, {
        isPublic: newPublic,
        publicRole,
      });
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(`Failed to update public access: ${err.message}`);
    }
  };

  const handlePublicRoleChange = async (newRole) => {
    setPublicRole(newRole);
    try {
      await api.documents.updatePermissions(document.id, {
        isPublic: true,
        publicRole: newRole,
      });
      if (onUpdated) onUpdated();
    } catch (err) {
      alert(`Failed to update public role: ${err.message}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-slate-900 dark:text-brand-50" />
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Share "{document?.title}"
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5">
          {/* Invite Member Form */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Invite Collaborator by Email
            </label>
            <form onSubmit={handleInviteUser} className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colleague@example.com"
                className="flex-1 text-sm bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-brand-500"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="text-xs bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-2 outline-none"
              >
                <option value="editor">Editor</option>
                <option value="commenter">Commenter</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="submit"
                disabled={!email.trim() || submitting}
                className="px-3.5 py-2 bg-brand-200 text-slate-900 text-xs font-medium rounded-xl hover:bg-brand-100 disabled:opacity-50 transition shrink-0"
              >
                Invite
              </button>
            </form>
          </div>

          {/* Current Collaborators List */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              People with Access
            </label>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {/* Owner */}
              <div className="flex items-center justify-between p-2 rounded-lg bg-brand-50 dark:bg-slate-800/60 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-slate-900" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Owner</span>
                </div>
                <span className="text-slate-500 font-medium">Full Control</span>
              </div>

              {/* Invited Members */}
              {document?.permissions?.map((p) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between p-2 rounded-lg bg-brand-50 dark:bg-slate-800/60 text-xs"
                >
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {p.userName || p.userEmail || p.userId}
                    </span>
                    <span className="text-[11px] text-slate-400 ml-1">({p.role})</span>
                  </div>
                  <button
                    onClick={() => handleRemoveUser(p.userId)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition"
                    title="Remove access"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* General / Public Access */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isPublic ? (
                  <Globe className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-400" />
                )}
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {isPublic ? 'Public Access Enabled' : 'Restricted Access'}
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {isPublic
                      ? 'Anyone with the link can view or edit'
                      : 'Only explicitly invited people can open'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isPublic && (
                  <select
                    value={publicRole}
                    onChange={(e) => handlePublicRoleChange(e.target.value)}
                    className="text-xs bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 outline-none"
                  >
                    <option value="viewer">Viewer</option>
                    <option value="commenter">Commenter</option>
                    <option value="editor">Editor</option>
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => handleTogglePublic(!isPublic)}
                  className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors ${
                    isPublic ? 'bg-brand-200' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      isPublic ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer: Copy Link */}
        <div className="flex items-center justify-between p-4 bg-brand-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Link Copied!' : 'Copy Share Link'}</span>
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-300 transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
