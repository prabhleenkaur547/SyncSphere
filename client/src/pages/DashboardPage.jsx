import React, { useState, useEffect } from 'react';
import {
  FileText,
  Layout,
  Plus,
  Search,
  Star,
  Clock,
  Trash2,
  Layers,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function DashboardPage({ onSelectDocument }) {
  const { user, logout } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'doc' | 'board' | 'starred'
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('doc');
  const [creating, setCreating] = useState(false);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await api.documents.list();
      setDocuments(res.documents || []);
    } catch (err) {
      console.error('Failed to load documents', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleCreateDocument = async (e) => {
    e.preventDefault();
    if (creating) return;

    try {
      setCreating(true);
      const res = await api.documents.create({
        title: newTitle.trim() || undefined,
        type: newType,
      });
      setShowCreateModal(false);
      setNewTitle('');
      await fetchDocuments();
      if (res.document?.id) {
        onSelectDocument(res.document.id);
      }
    } catch (err) {
      alert(`Failed to create document: ${err.message}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (e, docId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      await api.documents.delete(docId);
      await fetchDocuments();
    } catch (err) {
      alert(`Failed to delete document: ${err.message}`);
    }
  };

  const handleToggleStar = async (e, doc) => {
    e.stopPropagation();
    try {
      await api.documents.update(doc.id, { starred: !doc.starred });
      await fetchDocuments();
    } catch (err) {
      console.error('Failed to star document', err);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    if (activeTab === 'doc' && doc.type !== 'doc') return false;
    if (activeTab === 'board' && doc.type !== 'board') return false;
    if (activeTab === 'starred' && !doc.starred) return false;
    if (searchQuery.trim()) {
      return doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-brand-50 dark:bg-slate-950 flex flex-col">
      {/* Top Navigation */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-brand-200 text-slate-900 shadow-md shadow-brand-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              SyncSphere
            </h1>
            <p className="text-[11px] text-slate-500">Real-Time Collaborative Workspace</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-slate-800">
            <div
              className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shadow-sm"
              style={{ backgroundColor: user?.avatarColor || '#FFC2D1' }}
            >
              {user?.name?.[0] || 'U'}
            </div>
            <div className="hidden md:block text-left">
              <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                {user?.name}
              </span>
              <span className="block text-[10px] text-slate-400">{user?.email}</span>
            </div>
            <button
              onClick={logout}
              className="text-xs text-slate-400 hover:text-rose-600 ml-2 font-medium"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {/* Banner with Action Buttons */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Documents & Whiteboards
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Create, edit, and collaborate seamlessly with conflict-free Yjs CRDT synchronization.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setNewType('doc');
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-brand-200 hover:bg-brand-100 text-slate-900 text-xs font-semibold rounded-xl shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              <span>New Document</span>
            </button>

            <button
              onClick={() => {
                setNewType('board');
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              <span>New Whiteboard</span>
            </button>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 dark:bg-slate-800/60 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-brand-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All Items ({documents.length})
            </button>
            <button
              onClick={() => setActiveTab('doc')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'doc'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-brand-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Docs ({documents.filter((d) => d.type === 'doc').length})
            </button>
            <button
              onClick={() => setActiveTab('board')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'board'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-brand-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Whiteboards ({documents.filter((d) => d.type === 'board').length})
            </button>
            <button
              onClick={() => setActiveTab('starred')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'starred'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-brand-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Starred
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:border-brand-500 text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        {/* Document Grid */}
        {loading ? (
          <div className="text-center py-20 text-slate-400">
            <div className="w-6 h-6 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading workspace documents...
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8">
            <Layers className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
              No documents found
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Get started by creating your first collaborative rich-text document or infinite-canvas whiteboard!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDocs.map((doc) => {
              const isBoard = doc.type === 'board';
              return (
                <div
                  key={doc.id}
                  onClick={() => onSelectDocument(doc.id)}
                  className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500 dark:hover:border-brand-500 rounded-2xl p-5 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Top row */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isBoard ? (
                          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                            <Layout className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="p-2 rounded-xl bg-brand-50 dark:bg-slate-800/60 text-slate-900 dark:text-brand-50">
                            <FileText className="w-5 h-5" />
                          </div>
                        )}
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {isBoard ? 'Whiteboard' : 'Doc'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleToggleStar(e, doc)}
                          className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition ${
                            doc.starred ? 'text-amber-500 fill-amber-500' : 'text-slate-400'
                          }`}
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        {doc.userRole === 'owner' && (
                          <button
                            onClick={(e) => handleDelete(e, doc.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition opacity-0 group-hover:opacity-100"
                            title="Delete document"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 group-hover:text-slate-900 transition truncate mb-1">
                      {doc.title}
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-2">
                      {isBoard
                        ? 'Infinite whiteboard with shapes, drawings and sticky notes'
                        : 'Rich text collaborative document with TipTap and Yjs'}
                    </p>
                  </div>

                  {/* Metadata footer */}
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-[10px]">
                        v{doc.version || 1}
                      </span>
                      <span className="text-slate-900 dark:text-brand-50 font-semibold uppercase text-[10px]">
                        {doc.userRole}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              Create New {newType === 'board' ? 'Whiteboard' : 'Document'}
            </h3>

            <form onSubmit={handleCreateDocument} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={newType === 'board' ? 'e.g. System Design Architecture' : 'e.g. Project 19 Specs'}
                  autoFocus
                  className="w-full text-sm bg-brand-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Workspace Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewType('doc')}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition ${
                      newType === 'doc'
                        ? 'border-brand-600 bg-brand-50/50 dark:bg-slate-700/40 text-slate-900'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <FileText className="w-5 h-5" />
                    <span className="text-xs font-semibold">Rich Text Doc</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewType('board')}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition ${
                      newType === 'board'
                        ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                  >
                    <Layout className="w-5 h-5" />
                    <span className="text-xs font-semibold">Whiteboard</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-brand-200 text-slate-900 text-xs font-semibold rounded-xl hover:bg-brand-100 transition shadow-md disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
