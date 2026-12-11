import React, { useRef, useState } from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Underline from '@tiptap/extension-underline';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Image from '@tiptap/extension-image';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Code,
  Quote,
  Table as TableIcon,
  Image as ImageIcon,
  MessageSquarePlus,
} from 'lucide-react';
import { api } from '../services/api.js';

export function DocumentEditor({ ydoc, provider, currentUser, canEdit = true, onAddComment }) {
  const fileInputRef = useRef(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const editor = useEditor(
    {
      editable: canEdit,
      extensions: [
        StarterKit.configure({
          history: false, // Yjs handles undo/redo natively
        }),
        Underline,
        Placeholder.configure({
          placeholder: 'Start writing or press "/" for commands...',
        }),
        Table.configure({
          resizable: true,
        }),
        TableRow,
        TableHeader,
        TableCell,
        Image.configure({
          inline: true,
          allowBase64: true,
        }),
        Collaboration.configure({
          document: ydoc,
        }),
        CollaborationCursor.configure({
          provider: provider,
          user: {
            name: currentUser?.name || 'Anonymous',
            color: currentUser?.avatarColor || '#FFC2D1',
          },
        }),
      ],
    },
    [ydoc, provider, canEdit]
  );

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editor) return;

    try {
      setUploadingImage(true);
      const res = await api.upload.file(file);
      if (res.file?.url) {
        editor.chain().focus().setImage({ src: res.file.url, alt: file.name }).run();
      }
    } catch (err) {
      alert(`Image upload failed: ${err.message}`);
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCommentOnSelection = () => {
    if (!editor || !onAddComment) return;
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, ' ');
    onAddComment({ from, to, text: selectedText });
  };

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="flex items-center gap-2 text-sm">
          <span className="w-2 h-2 rounded-full bg-brand-500 animate-ping"></span>
          Initializing collaborative CRDT editor...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
      {/* Editor Toolbar */}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-1 p-2 bg-brand-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            disabled={!editor.can().chain().focus().toggleBold().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('bold') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            disabled={!editor.can().chain().focus().toggleItalic().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('italic') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('underline') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Underline (Ctrl+U)"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('strike') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Strikethrough"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('heading', { level: 1 }) ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Heading 1"
          >
            <Heading1 className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('heading', { level: 2 }) ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Heading 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('heading', { level: 3 }) ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Heading 3"
          >
            <Heading3 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('bulletList') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('orderedList') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('codeBlock') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Code Block"
          >
            <Code className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor.isActive('blockquote') ? 'bg-brand-100 text-slate-900 dark:bg-slate-700/60 dark:text-brand-50' : ''
            }`}
            title="Blockquote"
          >
            <Quote className="w-4 h-4" />
          </button>

          <button
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            title="Insert Table (3x3)"
          >
            <TableIcon className="w-4 h-4" />
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImage}
            className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            title="Upload Image"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />

          <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1" />

          {/* Inline Comment trigger */}
          <button
            onClick={handleCommentOnSelection}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition"
            title="Comment on selection"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>Comment</span>
          </button>
        </div>
      )}

      {/* Editor Content Area */}
      <div className="flex-1 p-8 sm:p-12 overflow-y-auto max-w-4xl mx-auto w-full">
        <EditorContent editor={editor} className="tiptap prose dark:prose-invert max-w-none focus:outline-none" />
      </div>
    </div>
  );
}
