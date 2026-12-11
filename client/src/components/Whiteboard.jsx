import React, { useRef, useState, useEffect } from 'react';
import {
  MousePointer,
  Pencil,
  Eraser,
  Square,
  Circle,
  ArrowRight,
  Minus,
  StickyNote,
  Type,
  Trash2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { isPointNearElement } from '../utils/eraser.js';

const COLORS = [
  '#0f172a', // Slate black
  '#FFC2D1', // Indigo
  '#059669', // Emerald
  '#d97706', // Amber
  '#dc2626', // Red
  '#7c3aed', // Purple
  '#0891b2', // Cyan
];

const NOTE_COLORS = [
  '#fef08a', // Yellow
  '#bbf7d0', // Green
  '#fed7aa', // Orange
  '#fbcfe8', // Pink
  '#bae6fd', // Blue
];

export function Whiteboard({ ydoc, provider, currentUser, canEdit = true }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [activeTool, setActiveTool] = useState('pencil'); // 'select' | 'pencil' | 'eraser' | 'rect' | 'circle' | 'arrow' | 'line' | 'note' | 'text'
  const [activeColor, setActiveColor] = useState('#FFC2D1');
  const [strokeWidth] = useState(3);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [elements, setElements] = useState([]);
  const [remoteCursors, setRemoteCursors] = useState([]);

  const isDrawing = useRef(false);
  const currentPath = useRef([]);
  const dragStart = useRef({ x: 0, y: 0 });
  // Yjs shared array for whiteboard elements
  useEffect(() => {
    if (!ydoc) return;
    const yElements = ydoc.getArray('whiteboard-elements');

    const updateFromYjs = () => {
      setElements(yElements.toArray());
    };

    yElements.observe(updateFromYjs);
    updateFromYjs();

    return () => {
      yElements.unobserve(updateFromYjs);
    };
  }, [ydoc]);

  // Remote cursor awareness
  useEffect(() => {
    if (!provider) return;
    const awareness = provider.awareness;

    const handleAwareness = () => {
      const states = awareness.getStates();
      const cursors = [];
      states.forEach((state, clientID) => {
        if (state.user && state.boardCursor && state.user.id !== currentUser?.id) {
          cursors.push({
            clientID,
            user: state.user,
            ...state.boardCursor,
          });
        }
      });
      setRemoteCursors(cursors);
    };

    awareness.on('change', handleAwareness);
    return () => {
      awareness.off('change', handleAwareness);
    };
  }, [provider, currentUser?.id]);

  // Convert screen coordinates to canvas world coordinates
  const getCanvasCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    return {
      x: (screenX - pan.x) / zoom,
      y: (screenY - pan.y) / zoom,
    };
  };

  const broadcastCursor = (coords) => {
    if (provider?.awareness) {
      provider.awareness.setLocalStateField('boardCursor', coords);
    }
  };

  const eraseElementAt = (coords) => {
    if (!ydoc) return;
    const yElements = ydoc.getArray('whiteboard-elements');
    const currentElements = yElements.toArray();
    const tolerance = 10 / zoom;

    for (let index = currentElements.length - 1; index >= 0; index--) {
      if (isPointNearElement(coords, currentElements[index], tolerance)) {
        yElements.delete(index, 1);
        return;
      }
    }
  };

  const handleMouseDown = (e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      // Middle click or Alt+click pans canvas
      setIsPanning(true);
      dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      return;
    }

    if (!canEdit) return;

    const coords = getCanvasCoords(e);
    isDrawing.current = true;
    dragStart.current = coords;

    if (activeTool === 'eraser') {
      eraseElementAt(coords);
    } else if (activeTool === 'pencil') {
      currentPath.current = [coords];
    } else if (['rect', 'circle', 'arrow', 'line'].includes(activeTool)) {
      currentPath.current = [coords, coords];
    } else if (activeTool === 'note') {
      const newNote = {
        id: `el_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        type: 'note',
        x: coords.x - 75,
        y: coords.y - 75,
        width: 150,
        height: 150,
        color: NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
        text: 'New Sticky Note\n(Click to edit)',
      };
      addElement(newNote);
      isDrawing.current = false;
      setActiveTool('select');
    } else if (activeTool === 'text') {
      const newText = {
        id: `el_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        type: 'text',
        x: coords.x,
        y: coords.y,
        color: activeColor,
        text: 'Type text here...',
      };
      addElement(newText);
      isDrawing.current = false;
      setActiveTool('select');
    }
  };

  const handleMouseMove = (e) => {
    const coords = getCanvasCoords(e);
    broadcastCursor(coords);

    if (isPanning) {
      setPan({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
      return;
    }

    if (!isDrawing.current || !canEdit) return;

    if (activeTool === 'eraser') {
      eraseElementAt(coords);
    } else if (activeTool === 'pencil') {
      currentPath.current.push(coords);
      renderCanvas();
    } else if (['rect', 'circle', 'arrow', 'line'].includes(activeTool)) {
      currentPath.current[1] = coords;
      renderCanvas();
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (!isDrawing.current || !canEdit) return;
    isDrawing.current = false;

    if (activeTool === 'eraser') return;

    if (activeTool === 'pencil' && currentPath.current.length > 1) {
      const newElement = {
        id: `el_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        type: 'pencil',
        points: currentPath.current,
        color: activeColor,
        strokeWidth,
      };
      addElement(newElement);
    } else if (['rect', 'circle', 'arrow', 'line'].includes(activeTool) && currentPath.current.length === 2) {
      const [start, end] = currentPath.current;
      const newElement = {
        id: `el_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        type: activeTool,
        start,
        end,
        color: activeColor,
        strokeWidth,
      };
      addElement(newElement);
    }
    currentPath.current = [];
    renderCanvas();
  };

  const addElement = (newElement) => {
    if (!ydoc) return;
    const yElements = ydoc.getArray('whiteboard-elements');
    yElements.push([newElement]);
  };

  const clearBoard = () => {
    if (!ydoc || !canEdit) return;
    if (window.confirm('Are you sure you want to clear the whiteboard canvas for all users?')) {
      const yElements = ydoc.getArray('whiteboard-elements');
      yElements.delete(0, yElements.length);
    }
  };

  const handleTextChange = (id, newText) => {
    if (!ydoc || !canEdit) return;
    const yElements = ydoc.getArray('whiteboard-elements');
    const arr = yElements.toArray();
    const idx = arr.findIndex((el) => el.id === id);
    if (idx !== -1) {
      const updated = { ...arr[idx], text: newText };
      ydoc.transact(() => {
        yElements.delete(idx, 1);
        yElements.insert(idx, [updated]);
      });
    }
  };

  // Canvas rendering loop
  const renderCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Handle high DPI
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Apply Pan & Zoom
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Draw grid lines
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.5 / zoom;
    const gridSize = 40;
    const startX = Math.floor(-pan.x / zoom / gridSize) * gridSize;
    const endX = startX + (rect.width / zoom) + gridSize;
    const startY = Math.floor(-pan.y / zoom / gridSize) * gridSize;
    const endY = startY + (rect.height / zoom) + gridSize;

    ctx.beginPath();
    for (let x = startX; x <= endX; x += gridSize) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += gridSize) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();

    // Draw saved CRDT elements
    elements.forEach((el) => {
      ctx.strokeStyle = el.color || '#FFC2D1';
      ctx.lineWidth = el.strokeWidth || 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (el.type === 'pencil' && el.points?.length > 1) {
        ctx.beginPath();
        ctx.moveTo(el.points[0].x, el.points[0].y);
        for (let i = 1; i < el.points.length; i++) {
          ctx.lineTo(el.points[i].x, el.points[i].y);
        }
        ctx.stroke();
      } else if (el.type === 'rect') {
        const x = Math.min(el.start.x, el.end.x);
        const y = Math.min(el.start.y, el.end.y);
        const w = Math.abs(el.end.x - el.start.x);
        const h = Math.abs(el.end.y - el.start.y);
        ctx.strokeRect(x, y, w, h);
      } else if (el.type === 'circle') {
        const cx = (el.start.x + el.end.x) / 2;
        const cy = (el.start.y + el.end.y) / 2;
        const rx = Math.abs(el.end.x - el.start.x) / 2;
        const ry = Math.abs(el.end.y - el.start.y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (el.type === 'line' || el.type === 'arrow') {
        ctx.beginPath();
        ctx.moveTo(el.start.x, el.start.y);
        ctx.lineTo(el.end.x, el.end.y);
        ctx.stroke();

        if (el.type === 'arrow') {
          // Arrowhead math
          const angle = Math.atan2(el.end.y - el.start.y, el.end.x - el.start.x);
          const headlen = 14;
          ctx.beginPath();
          ctx.moveTo(el.end.x, el.end.y);
          ctx.lineTo(
            el.end.x - headlen * Math.cos(angle - Math.PI / 6),
            el.end.y - headlen * Math.sin(angle - Math.PI / 6)
          );
          ctx.moveTo(el.end.x, el.end.y);
          ctx.lineTo(
            el.end.x - headlen * Math.cos(angle + Math.PI / 6),
            el.end.y - headlen * Math.sin(angle + Math.PI / 6)
          );
          ctx.stroke();
        }
      }
    });

    // Draw active drawing shape preview
    if (isDrawing.current && currentPath.current.length > 0) {
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (activeTool === 'pencil' && currentPath.current.length > 1) {
        ctx.beginPath();
        ctx.moveTo(currentPath.current[0].x, currentPath.current[0].y);
        for (let i = 1; i < currentPath.current.length; i++) {
          ctx.lineTo(currentPath.current[i].x, currentPath.current[i].y);
        }
        ctx.stroke();
      } else if (currentPath.current.length === 2) {
        const [start, end] = currentPath.current;
        if (activeTool === 'rect') {
          const x = Math.min(start.x, end.x);
          const y = Math.min(start.y, end.y);
          const w = Math.abs(end.x - start.x);
          const h = Math.abs(end.y - start.y);
          ctx.strokeRect(x, y, w, h);
        } else if (activeTool === 'circle') {
          const cx = (start.x + end.x) / 2;
          const cy = (start.y + end.y) / 2;
          const rx = Math.abs(end.x - start.x) / 2;
          const ry = Math.abs(end.y - start.y) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
          ctx.stroke();
        } else if (activeTool === 'line' || activeTool === 'arrow') {
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  };

  useEffect(() => {
    renderCanvas();
  }, [elements, pan, zoom, activeColor, strokeWidth]);

  return (
    <div
      ref={containerRef}
      className="relative flex-1 w-full h-full bg-slate-100 dark:bg-slate-950 overflow-hidden select-none"
    >
      {/* Floating Toolbar */}
      {canEdit && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTool('select')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'select'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Select & Pan"
          >
            <MousePointer className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('pencil')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'pencil'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Freehand Pencil"
          >
            <Pencil className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('eraser')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'eraser'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Eraser"
            aria-label="Eraser"
            aria-pressed={activeTool === 'eraser'}
          >
            <Eraser className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('rect')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'rect'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Rectangle"
          >
            <Square className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('circle')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'circle'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Circle / Ellipse"
          >
            <Circle className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('arrow')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'arrow'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Arrow"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('line')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'line'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Line"
          >
            <Minus className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('note')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'note'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Sticky Note"
          >
            <StickyNote className="w-4 h-4" />
          </button>

          <button
            onClick={() => setActiveTool('text')}
            className={`p-2 rounded-xl transition ${
              activeTool === 'text'
                ? 'bg-brand-200 text-slate-900 shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Text Card"
          >
            <Type className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />

          {/* Color Palette */}
          <div className="flex items-center gap-1 px-1">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setActiveColor(c)}
                className={`w-5 h-5 rounded-full transition-transform ${
                  activeColor === c ? 'scale-125 ring-2 ring-brand-500 ring-offset-2' : 'hover:scale-110'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />

          <button
            onClick={clearBoard}
            className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
            title="Clear Whiteboard"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Zoom & Canvas Controls */}
      <div className="absolute bottom-4 left-4 z-20 flex items-center gap-1.5 p-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-xl shadow-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
        <button
          onClick={() => setZoom((z) => Math.max(0.2, z - 0.1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="text-xs font-semibold px-1.5 min-w-[42px] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium ml-1"
          title="Reset View"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main HTML5 Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        className="w-full h-full cursor-crosshair"
      />

      {/* HTML Overlay for Sticky Notes & Editable Text Cards */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {elements
          .filter((el) => el.type === 'note' || el.type === 'text')
          .map((el) => {
            if (el.type === 'note') {
              return (
                <div
                  key={el.id}
                  className="absolute pointer-events-auto shadow-xl rounded-lg p-3 flex flex-col font-sans transition-shadow hover:shadow-2xl border border-black/10"
                  style={{
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: `${el.width || 150}px`,
                    minHeight: `${el.height || 150}px`,
                    backgroundColor: el.color || '#fef08a',
                    pointerEvents: activeTool === 'eraser' ? 'none' : 'auto',
                  }}
                >
                  <textarea
                    defaultValue={el.text}
                    onBlur={(e) => handleTextChange(el.id, e.target.value)}
                    disabled={!canEdit}
                    className="w-full h-full bg-transparent resize-none border-none outline-none text-slate-800 text-sm font-medium leading-relaxed"
                  />
                </div>
              );
            }

            if (el.type === 'text') {
              return (
                <div
                  key={el.id}
                  className="absolute pointer-events-auto p-1 font-sans"
                  style={{
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    color: el.color || '#FFC2D1',
                    pointerEvents: activeTool === 'eraser' ? 'none' : 'auto',
                  }}
                >
                  <input
                    type="text"
                    defaultValue={el.text}
                    onBlur={(e) => handleTextChange(el.id, e.target.value)}
                    disabled={!canEdit}
                    className="bg-transparent border-b border-brand-400 outline-none text-base font-semibold px-1"
                  />
                </div>
              );
            }
            return null;
          })}

        {/* Remote Collaborator Live Pointers */}
        {remoteCursors.map((cursor) => (
          <div
            key={cursor.clientID}
            className="absolute pointer-events-none transition-all duration-75 ease-out z-30"
            style={{
              left: `${cursor.x}px`,
              top: `${cursor.y}px`,
            }}
          >
            <svg
              className="w-5 h-5 -rotate-45 drop-shadow-md"
              viewBox="0 0 24 24"
              fill={cursor.user?.color || '#FFC2D1'}
            >
              <path d="M3 3l7 18 3-7 7-3L3 3z" />
            </svg>
            <div
              className="text-[11px] font-semibold text-white px-2 py-0.5 rounded-md shadow-md -mt-1 ml-3 whitespace-nowrap"
              style={{ backgroundColor: cursor.user?.color || '#FFC2D1' }}
            >
              {cursor.user?.name || 'Collaborator'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
