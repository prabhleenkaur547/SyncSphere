import React, { useState } from 'react';
import {
  FileText,
  Layout,
  Share2,
  Download,
  History,
  MessageSquare,
  LogOut,
  ChevronLeft,
  Sun,
  Moon,
} from 'lucide-react';
import { OfflineBadge } from './OfflineBadge.jsx';
import { PresenceAvatars } from './PresenceAvatars.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar({
  document,
  onTitleChange,
  status,
  isSynced,
  collaborators,
  onOpenShare,
  onOpenExport,
  onOpenHistory,
  onOpenComments,
  onBackToDashboard,
  commentsCount = 0,
}) {
  const { user, logout } = useAuth();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [title, setTitle] = useState(document?.title || 'Untitled');
  const [darkMode, setDarkMode] = useState(() =>
    globalThis.document.documentElement.classList.contains('dark')
  );

  const toggleDarkMode = () => {
    setDarkMode((currentMode) => {
      const nextMode = !currentMode;
      globalThis.document.documentElement.classList.toggle('dark', nextMode);
      window.localStorage.setItem('syncsphere-theme', nextMode ? 'dark' : 'light');
      return nextMode;
    });
  };

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (title.trim() && title !== document?.title && onTitleChange) {
      onTitleChange(title.trim());
    }
  };

  return (
    <header className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 flex items-center justify-between z-30 select-none">
      {/* Left: Back button, Doc Icon, Editable Title, Status */}
      <div className="flex items-center gap-3">
        {onBackToDashboard && (
          <button
            onClick={onBackToDashboard}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Back to Workspace Dashboard"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2">
          {document?.type === 'board' ? (
            <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <Layout className="w-4 h-4" />
            </div>
          ) : (
            <div className="p-1.5 rounded-lg bg-brand-100 dark:bg-slate-800/60 text-slate-900 dark:text-brand-50">
              <FileText className="w-4 h-4" />
            </div>
          )}

          {isEditingTitle ? (
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleTitleSubmit()}
              autoFocus
              className="text-sm font-semibold bg-transparent border-b border-brand-500 outline-none px-1 text-slate-900 dark:text-white min-w-[150px]"
            />
          ) : (
            <h1
              onClick={() => setIsEditingTitle(true)}
              className="text-sm font-semibold text-slate-900 dark:text-white cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 px-2 py-0.5 rounded transition truncate max-w-[200px] sm:max-w-xs"
              title="Click to rename"
            >
              {document?.title || 'Untitled'}
            </h1>
          )}
        </div>

        <OfflineBadge status={status} isSynced={isSynced} />
      </div>

      {/* Middle: Active Collaborators */}
      <div className="hidden sm:flex items-center">
        <PresenceAvatars collaborators={collaborators} currentUserId={user?.id} />
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5">
        {/* Version History Toggle */}
        <button
          onClick={onOpenHistory}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Version History & Snapshots"
        >
          <History className="w-4 h-4" />
        </button>

        {/* Comments Toggle */}
        <button
          onClick={onOpenComments}
          className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Comments & Discussions"
        >
          <MessageSquare className="w-4 h-4" />
          {commentsCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-200 text-slate-900 text-[10px] font-bold flex items-center justify-center">
              {commentsCount}
            </span>
          )}
        </button>

        {/* Export Button */}
        <button
          onClick={onOpenExport}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Export Document (Markdown, HTML, JSON)"
        >
          <Download className="w-4 h-4" />
        </button>

        {/* Share Button */}
        <button
          onClick={onOpenShare}
          className="flex items-center gap-1 px-3 py-1.5 bg-brand-200 hover:bg-brand-100 text-slate-900 rounded-lg text-xs font-semibold shadow-sm transition"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share</span>
        </button>

        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* User Avatar & Logout */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div
            className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center"
            style={{ backgroundColor: user?.avatarColor || '#FFC2D1' }}
            title={user?.name}
          >
            {user?.name?.[0] || 'U'}
          </div>
          <button
            onClick={logout}
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
