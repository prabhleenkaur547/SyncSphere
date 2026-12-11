import React from 'react';
export function PresenceAvatars({ collaborators = [], currentUserId }) {
  if (!collaborators || collaborators.length === 0) return null;

  return (
    <div className="flex items-center gap-1">
      <div className="flex -space-x-2 overflow-hidden items-center py-1">
        {collaborators.map((user, idx) => {
          const isMe = user.id === currentUserId;
          const initials = user.name
            ? user.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .substring(0, 2)
            : 'U';

          return (
            <div
              key={user.clientID || idx}
              className="relative inline-block w-7 h-7 rounded-full text-white text-xs font-semibold flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-sm cursor-pointer transition-transform hover:scale-110 hover:z-20"
              style={{ backgroundColor: user.color || '#FFC2D1' }}
              title={`${user.name || 'User'} (${user.role || 'collaborator'})${isMe ? ' (You)' : ''}`}
            >
              {initials}
              {isMe && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-white" />
              )}
            </div>
          );
        })}
      </div>
      <span className="text-xs text-slate-500 font-medium ml-1 hidden md:inline">
        {collaborators.length} active
      </span>
    </div>
  );
}
