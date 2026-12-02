import React, { useMemo, useRef, useState } from 'react';
import {
  compileAnnotationElements,
  compileConnectorElements,
  compileDocumentToElements,
  compileNodeElements,
} from '../export/sceneCompiler';
import { clamp, round2 } from '../primitives/mathHelpers';
import {
  CanvasAnnotation,
  CanvasConnector,
  CanvasDocument,
  CanvasNode,
} from '../types/scene';
import { VectorElementSvg } from './VectorElementSvg';

export type SelectedEntity =
  | { kind: 'node'; id: string }
  | { kind: 'connector'; id: string }
  | { kind: 'annotation'; id: string }
  | null;

interface CanvasWorkspaceProps {
  doc: CanvasDocument;
  lang: 'zh' | 'en';
  zoom: number;
  snapGrid: boolean;
  selected: SelectedEntity;
  onSelect: (sel: SelectedEntity) => void;
  onUpdateNode: (id: string, patch: Partial<CanvasNode>, commit?: boolean) => void;
  onUpdateConnector: (id: string, patch: Partial<CanvasConnector>, commit?: boolean) => void;
  onUpdateAnnotation: (id: string, patch: Partial<CanvasAnnotation>, commit?: boolean) => void;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragState {
  mode: 'move-node' | 'resize-node' | 'move-ann' | 'resize-ann' | 'move-conn-p1' | 'move-conn-p2' | 'move-conn-both';
  id: string;
  startMouseX: number;
  startMouseY: number;
  initRect?: { x: number; y: number; w: number; h: number };
  initPts?: { x1: number; y1: number; x2: number; y2: number };
  handle?: ResizeHandle;
}

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  doc,
  lang,
  zoom,
  snapGrid,
  selected,
  onSelect,
  onUpdateNode,
  onUpdateConnector,
  onUpdateAnnotation,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);

  const { palette } = useMemo(() => compileDocumentToElements(doc, lang), [doc, lang]);

  const toCanvasCoords = (clientX: number, clientY: number): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * doc.width;
    const y = ((clientY - rect.top) / Math.max(1, rect.height)) * doc.height;
    return { x, y };
  };

  const snapVal = (v: number): number => (snapGrid ? Math.round(v / 10) * 10 : round2(v));

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
    const dx = pt.x - drag.startMouseX;
    const dy = pt.y - drag.startMouseY;

    if (drag.mode === 'move-node' && drag.initRect) {
      const nx = clamp(snapVal(drag.initRect.x + dx), 0, doc.width - drag.initRect.w);
      const ny = clamp(snapVal(drag.initRect.y + dy), 0, doc.height - drag.initRect.h);
      onUpdateNode(drag.id, { x: nx, y: ny }, false);
    } else if (drag.mode === 'resize-node' && drag.initRect && drag.handle) {
      const r = applyResize(drag.initRect, drag.handle, dx, dy, 120, 90, doc.width, doc.height, snapGrid);
      onUpdateNode(drag.id, r, false);
    } else if (drag.mode === 'move-ann' && drag.initRect) {
      const nx = clamp(snapVal(drag.initRect.x + dx), 0, doc.width - drag.initRect.w);
      const ny = clamp(snapVal(drag.initRect.y + dy), 0, doc.height - drag.initRect.h);
      onUpdateAnnotation(drag.id, { x: nx, y: ny }, false);
    } else if (drag.mode === 'resize-ann' && drag.initRect && drag.handle) {
      const r = applyResize(drag.initRect, drag.handle, dx, dy, 48, 20, doc.width, doc.height, snapGrid);
      onUpdateAnnotation(drag.id, r, false);
    } else if (drag.mode === 'move-conn-p1' && drag.initPts) {
      onUpdateConnector(
        drag.id,
        {
          x1: clamp(snapVal(drag.initPts.x1 + dx), 6, doc.width - 6),
          y1: clamp(snapVal(drag.initPts.y1 + dy), 6, doc.height - 6),
        },
        false
      );
    } else if (drag.mode === 'move-conn-p2' && drag.initPts) {
      onUpdateConnector(
        drag.id,
        {
          x2: clamp(snapVal(drag.initPts.x2 + dx), 6, doc.width - 6),
          y2: clamp(snapVal(drag.initPts.y2 + dy), 6, doc.height - 6),
        },
        false
      );
    } else if (drag.mode === 'move-conn-both' && drag.initPts) {
      const sdx = snapVal(dx);
      const sdy = snapVal(dy);
      onUpdateConnector(
        drag.id,
        {
          x1: clamp(drag.initPts.x1 + sdx, 6, doc.width - 6),
          y1: clamp(drag.initPts.y1 + sdy, 6, doc.height - 6),
          x2: clamp(drag.initPts.x2 + sdx, 6, doc.width - 6),
          y2: clamp(drag.initPts.y2 + sdy, 6, doc.height - 6),
        },
        false
      );
    }
  };

  const handlePointerUp = () => {
    if (!drag) return;
    if (drag.mode === 'move-node' || drag.mode === 'resize-node') {
      const n = doc.nodes.find((x) => x.id === drag.id);
      if (n) onUpdateNode(drag.id, { x: n.x, y: n.y, w: n.w, h: n.h }, true);
    } else if (drag.mode === 'move-ann' || drag.mode === 'resize-ann') {
      const a = doc.annotations.find((x) => x.id === drag.id);
      if (a) onUpdateAnnotation(drag.id, { x: a.x, y: a.y, w: a.w, h: a.h }, true);
    } else {
      const c = doc.connectors.find((x) => x.id === drag.id);
      if (c) onUpdateConnector(drag.id, { x1: c.x1, y1: c.y1, x2: c.x2, y2: c.y2 }, true);
    }
    setDrag(null);
  };

  const selectedBox = (() => {
    if (!selected) return null;
    if (selected.kind === 'node') {
      const n = doc.nodes.find((x) => x.id === selected.id);
      return n ? { kind: 'rect' as const, id: n.id, x: n.x, y: n.y, w: n.w, h: n.h, type: 'node' as const } : null;
    }
    if (selected.kind === 'annotation') {
      const a = doc.annotations.find((x) => x.id === selected.id);
      return a ? { kind: 'rect' as const, id: a.id, x: a.x, y: a.y, w: a.w, h: a.h, type: 'ann' as const } : null;
    }
    const c = doc.connectors.find((x) => x.id === selected.id);
    return c ? { kind: 'conn' as const, conn: c } : null;
  })();

  const handles: Array<{ key: ResizeHandle; cx: number; cy: number; cursor: string }> =
    selectedBox && selectedBox.kind === 'rect'
      ? [
          { key: 'nw', cx: selectedBox.x, cy: selectedBox.y, cursor: 'nwse-resize' },
          { key: 'n', cx: selectedBox.x + selectedBox.w / 2, cy: selectedBox.y, cursor: 'ns-resize' },
          { key: 'ne', cx: selectedBox.x + selectedBox.w, cy: selectedBox.y, cursor: 'nesw-resize' },
          { key: 'e', cx: selectedBox.x + selectedBox.w, cy: selectedBox.y + selectedBox.h / 2, cursor: 'ew-resize' },
          { key: 'se', cx: selectedBox.x + selectedBox.w, cy: selectedBox.y + selectedBox.h, cursor: 'nwse-resize' },
          { key: 's', cx: selectedBox.x + selectedBox.w / 2, cy: selectedBox.y + selectedBox.h, cursor: 'ns-resize' },
          { key: 'sw', cx: selectedBox.x, cy: selectedBox.y + selectedBox.h, cursor: 'nesw-resize' },
          { key: 'w', cx: selectedBox.x, cy: selectedBox.y + selectedBox.h / 2, cursor: 'ew-resize' },
        ]
      : [];

  const editingAnn = editingAnnId ? doc.annotations.find((a) => a.id === editingAnnId) : null;

  return (
    <main className="flex-1 min-w-0 bg-slate-950 relative overflow-auto flex items-center justify-center p-4">
      <div
        className="relative shadow-[0_24px_70px_rgba(0,0,0,0.65)] rounded-xl overflow-hidden border border-slate-800/90 transition-[width] duration-150"
        style={{
          width: `${Math.round(zoom * 100)}%`,
          maxWidth: `${Math.round(960 * zoom * 1.15)}px`,
          aspectRatio: '16 / 9',
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${doc.width} ${doc.height}`}
          className="w-full h-full block select-none"
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <pattern id="studio-grid-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="10" cy="10" r="0.7" fill={palette.gridDot} fillOpacity="0.45" />
            </pattern>
          </defs>

          {/* Slide Canvas Background */}
          <rect
            x={0}
            y={0}
            width={doc.width}
            height={doc.height}
            fill={palette.canvasBg}
            onPointerDown={() => {
              setEditingAnnId(null);
              onSelect(null);
            }}
          />
          {snapGrid && (
            <rect
              x={0}
              y={0}
              width={doc.width}
              height={doc.height}
              fill="url(#studio-grid-dots)"
              pointerEvents="none"
            />
          )}

          {/* Slide Title & Subtitle */}
          <VectorElementSvg
            idPrefix="slide-head"
            elements={[
              ...(doc.title.trim()
                ? [
                    {
                      kind: 'text' as const,
                      x: 24,
                      y: 12,
                      w: doc.width - 48,
                      h: 22,
                      text: doc.title,
                      fontSize: 15,
                      fontWeight: 'bold' as const,
                      color: palette.ink,
                      align: 'left' as const,
                      valign: 'middle' as const,
                    },
                  ]
                : []),
              ...(doc.subtitle.trim()
                ? [
                    {
                      kind: 'text' as const,
                      x: 24,
                      y: 33,
                      w: doc.width - 48,
                      h: 14,
                      text: doc.subtitle,
                      fontSize: 9.5,
                      color: palette.mutedInk,
                      align: 'left' as const,
                      valign: 'middle' as const,
                    },
                  ]
                : []),
            ]}
          />

          {/* Interactive Primitive Nodes */}
          {doc.nodes.map((node) => {
            const elems = compileNodeElements(node, palette, lang);
            return (
              <g
                key={node.id}
                className="cursor-move"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setEditingAnnId(null);
                  onSelect({ kind: 'node', id: node.id });
                  const pt = toCanvasCoords(e.clientX, e.clientY);
                  setDrag({
                    mode: 'move-node',
                    id: node.id,
                    startMouseX: pt.x,
                    startMouseY: pt.y,
                    initRect: { x: node.x, y: node.y, w: node.w, h: node.h },
                  });
                }}
              >
                <VectorElementSvg elements={elems} idPrefix={`node-${node.id}`} />
              </g>
            );
          })}

          {/* Interactive Connectors */}
          {doc.connectors.map((conn) => {
            const elems = compileConnectorElements(conn, palette);
            return (
              <g
                key={conn.id}
                className="cursor-move"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setEditingAnnId(null);
                  onSelect({ kind: 'connector', id: conn.id });
                  const pt = toCanvasCoords(e.clientX, e.clientY);
                  setDrag({
                    mode: 'move-conn-both',
                    id: conn.id,
                    startMouseX: pt.x,
                    startMouseY: pt.y,
                    initPts: { x1: conn.x1, y1: conn.y1, x2: conn.x2, y2: conn.y2 },
                  });
                }}
              >
                {/* Invisible wider hit target for effortless clicking */}
                <line
                  x1={conn.x1}
                  y1={conn.y1}
                  x2={conn.x2}
                  y2={conn.y2}
                  stroke="transparent"
                  strokeWidth={14}
                />
                <VectorElementSvg elements={elems} idPrefix={`conn-${conn.id}`} />
              </g>
            );
          })}

          {/* Interactive Annotations */}
          {doc.annotations.map((ann) => {
            const elems = compileAnnotationElements(ann, palette);
            return (
              <g
                key={ann.id}
                className="cursor-move"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSelect({ kind: 'annotation', id: ann.id });
                  const pt = toCanvasCoords(e.clientX, e.clientY);
                  setDrag({
                    mode: 'move-ann',
                    id: ann.id,
                    startMouseX: pt.x,
                    startMouseY: pt.y,
                    initRect: { x: ann.x, y: ann.y, w: ann.w, h: ann.h },
                  });
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onSelect({ kind: 'annotation', id: ann.id });
                  setEditingAnnId(ann.id);
                }}
              >
                <VectorElementSvg elements={elems} idPrefix={`ann-${ann.id}`} />
              </g>
            );
          })}

          {/* Selection Overlay & Resize Handles */}
          {selectedBox && selectedBox.kind === 'rect' && (
            <g>
              <rect
                x={selectedBox.x - 1}
                y={selectedBox.y - 1}
                width={selectedBox.w + 2}
                height={selectedBox.h + 2}
                rx={6}
                fill="none"
                stroke="#0EA5E9"
                strokeWidth={1.6}
                strokeDasharray="4 2"
                pointerEvents="none"
              />
              {handles.map((h) => (
                <rect
                  key={h.key}
                  x={h.cx - 4.5}
                  y={h.cy - 4.5}
                  width={9}
                  height={9}
                  rx={2}
                  fill="#FFFFFF"
                  stroke="#0284C7"
                  strokeWidth={1.5}
                  style={{ cursor: h.cursor }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const pt = toCanvasCoords(e.clientX, e.clientY);
                    setDrag({
                      mode: selectedBox.type === 'node' ? 'resize-node' : 'resize-ann',
                      id: selectedBox.id,
                      handle: h.key,
                      startMouseX: pt.x,
                      startMouseY: pt.y,
                      initRect: {
                        x: selectedBox.x,
                        y: selectedBox.y,
                        w: selectedBox.w,
                        h: selectedBox.h,
                      },
                    });
                  }}
                />
              ))}
            </g>
          )}

          {selectedBox && selectedBox.kind === 'conn' && (
            <g>
              <circle
                cx={selectedBox.conn.x1}
                cy={selectedBox.conn.y1}
                r={6}
                fill="#FFFFFF"
                stroke="#0284C7"
                strokeWidth={2}
                className="cursor-grab"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const pt = toCanvasCoords(e.clientX, e.clientY);
                  setDrag({
                    mode: 'move-conn-p1',
                    id: selectedBox.conn.id,
                    startMouseX: pt.x,
                    startMouseY: pt.y,
                    initPts: {
                      x1: selectedBox.conn.x1,
                      y1: selectedBox.conn.y1,
                      x2: selectedBox.conn.x2,
                      y2: selectedBox.conn.y2,
                    },
                  });
                }}
              />
              <circle
                cx={selectedBox.conn.x2}
                cy={selectedBox.conn.y2}
                r={6}
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth={1.8}
                className="cursor-grab"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const pt = toCanvasCoords(e.clientX, e.clientY);
                  setDrag({
                    mode: 'move-conn-p2',
                    id: selectedBox.conn.id,
                    startMouseX: pt.x,
                    startMouseY: pt.y,
                    initPts: {
                      x1: selectedBox.conn.x1,
                      y1: selectedBox.conn.y1,
                      x2: selectedBox.conn.x2,
                      y2: selectedBox.conn.y2,
                    },
                  });
                }}
              />
            </g>
          )}
        </svg>

        {/* Inline Double-Click Text Editor for Annotations */}
        {editingAnn && (
          <textarea
            autoFocus
            value={editingAnn.text}
            onChange={(e) => onUpdateAnnotation(editingAnn.id, { text: e.target.value }, true)}
            onBlur={() => setEditingAnnId(null)}
            style={{
              left: `${(editingAnn.x / doc.width) * 100}%`,
              top: `${(editingAnn.y / doc.height) * 100}%`,
              width: `${(editingAnn.w / doc.width) * 100}%`,
              height: `${(editingAnn.h / doc.height) * 100}%`,
            }}
            className="absolute z-20 p-1.5 text-xs bg-slate-900/95 text-white border-2 border-sky-400 rounded-md resize-none focus:outline-none shadow-xl"
          />
        )}
      </div>

      {/* Bottom Subtle Hint Pill */}
      <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/85 border border-slate-800 text-[11px] text-slate-400 pointer-events-none backdrop-blur-sm">
        {lang === 'zh'
          ? '提示：拖动积木改变排版 · 四角拖拽缩放 · 双击文字框直接编辑 · 右上角导出原生可编辑 PPTX'
          : 'Drag blocks to move · Drag handles to resize · Double-click text to edit · Export native OOXML PPTX'}
      </div>
    </main>
  );
};

function applyResize(
  init: { x: number; y: number; w: number; h: number },
  handle: ResizeHandle,
  dx: number,
  dy: number,
  minW: number,
  minH: number,
  maxW: number,
  maxH: number,
  snapGrid: boolean
): { x: number; y: number; w: number; h: number } {
  let { x, y, w, h } = init;
  const snap = (v: number) => (snapGrid ? Math.round(v / 10) * 10 : round2(v));

  if (handle.includes('e')) {
    w = clamp(snap(init.w + dx), minW, maxW - init.x);
  }
  if (handle.includes('s')) {
    h = clamp(snap(init.h + dy), minH, maxH - init.y);
  }
  if (handle.includes('w')) {
    const newX = clamp(snap(init.x + dx), 0, init.x + init.w - minW);
    w = init.x + init.w - newX;
    x = newX;
  }
  if (handle.includes('n')) {
    const newY = clamp(snap(init.y + dy), 0, init.y + init.h - minH);
    h = init.y + init.h - newY;
    y = newY;
  }
  return { x: round2(x), y: round2(y), w: round2(w), h: round2(h) };
}
