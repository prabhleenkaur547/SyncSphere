import React from 'react';
import { Download, FileText, Code2, Globe, X } from 'lucide-react';
import { api, getStoredToken } from '../services/api.js';

export function ExportModal({ document, onClose }) {
  const handleDownload = (format) => {
    const token = getStoredToken();
    const url = `${api.documents.getExportUrl(document.id, format)}&token=${token || ''}`;

    // Create an invisible anchor tag to trigger native browser file stream download
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${document.title.toLowerCase().replace(/\s+/g, '_')}.${format}`);
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-slate-900 dark:text-brand-50" />
            <h3 className="font-semibold text-slate-900 dark:text-white">Export Document</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-2.5">
          <button
            onClick={() => handleDownload('markdown')}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition text-left"
          >
            <div className="p-2 rounded-lg bg-brand-50 text-slate-900 dark:bg-slate-800 dark:text-brand-50">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Markdown (.md)
              </h4>
              <p className="text-xs text-slate-500">Standard GitHub-flavored markdown stream</p>
            </div>
          </button>

          <button
            onClick={() => handleDownload('html')}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition text-left"
          >
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">HTML (.html)</h4>
              <p className="text-xs text-slate-500">Standalone styled HTML document</p>
            </div>
          </button>

          <button
            onClick={() => handleDownload('json')}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 transition text-left"
          >
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">JSON (.json)</h4>
              <p className="text-xs text-slate-500">Raw CRDT elements & state vector data</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
