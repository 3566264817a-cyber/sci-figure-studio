import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Download,
  FileCode2,
  Grid,
  ImageDown,
  Languages,
  Presentation,
  Redo2,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CanvasWorkspace, SelectedEntity } from './components/CanvasWorkspace';
import { LeftCatalogPanel } from './components/LeftCatalogPanel';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { exportDocumentToPptxBlob } from './export/pptxExporter';
import { exportDocumentToPngBlob, renderDocumentToSvgString } from './export/svgExporter';
import { PALETTE_LIST } from './palettes/journalPalettes';
import { FIGURE_TEMPLATES, TEMPLATE_MAP } from './templates/figureTemplates';
import {
  CanvasAnnotation,
  CanvasConnector,
  CanvasDocument,
  CanvasNode,
  PaletteId,
  PrimitiveSpec,
} from './types/scene';

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

let uidSeq = 100;
function nextUid(prefix: string): string {
  uidSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidSeq}`;
}

interface EditorHistoryState {
  past: CanvasDocument[];
  present: CanvasDocument;
  future: CanvasDocument[];
}

export function App() {
  const [lang, setLang] = useState<'zh' | 'en'>('zh');
  const [editor, setEditor] = useState<EditorHistoryState>(() => ({
    past: [],
    present: FIGURE_TEMPLATES[0].buildDocument('zh'),
    future: [],
  }));
  const doc = editor.present;
  const [selected, setSelected] = useState<SelectedEntity>({ kind: 'node', id: 'n3' });
  const [zoom, setZoom] = useState(1);
  const [snapGrid, setSnapGrid] = useState(true);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const commitDoc = useCallback((updater: (prev: CanvasDocument) => CanvasDocument) => {
    setEditor((state) => {
      const next = updater(state.present);
      if (next === state.present) return state;
      return {
        past: [...state.past.slice(-39), state.present],
        present: next,
        future: [],
      };
    });
  }, []);

  const previewDoc = useCallback((updater: (prev: CanvasDocument) => CanvasDocument) => {
    setEditor((state) => ({
      ...state,
      present: updater(state.present),
    }));
  }, []);

  const handleUndo = useCallback(() => {
    setEditor((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future.slice(0, 39)],
      };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setEditor((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      return {
        past: [...state.past.slice(-39), state.present],
        present: next,
        future: state.future.slice(1),
      };
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!selected) return;
        e.preventDefault();
        if (selected.kind === 'node') {
          commitDoc((d) => ({ ...d, nodes: d.nodes.filter((n) => n.id !== selected.id) }));
        } else if (selected.kind === 'connector') {
          commitDoc((d) => ({
            ...d,
            connectors: d.connectors.filter((c) => c.id !== selected.id),
          }));
        } else if (selected.kind === 'annotation') {
          commitDoc((d) => ({
            ...d,
            annotations: d.annotations.filter((a) => a.id !== selected.id),
          }));
        }
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, commitDoc, handleUndo, handleRedo]);

  const showToast = (msg: string) => {
    setExportStatus(msg);
    setTimeout(() => {
      setExportStatus((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const handlePaletteChange = (paletteId: PaletteId) => {
    commitDoc((d) => ({ ...d, paletteId }));
  };

  const handleLoadTemplate = (templateId: string) => {
    const tpl = TEMPLATE_MAP[templateId];
    if (!tpl) return;
    const nextDoc = tpl.buildDocument(lang);
    commitDoc(() => nextDoc);
    setSelected(nextDoc.nodes[0] ? { kind: 'node', id: nextDoc.nodes[0].id } : null);
    showToast(
      lang === 'zh'
        ? `已载入模板：${tpl.nameZh}`
        : `Loaded template: ${tpl.nameEn}`
    );
  };

  const handleAddPrimitive = (spec: PrimitiveSpec) => {
    const offset = (doc.nodes.length % 5) * 26;
    const newNode: CanvasNode = {
      id: nextUid('node'),
      primitiveId: spec.id,
      x: Math.min(doc.width - spec.defaultSize.w - 20, 80 + offset),
      y: Math.min(doc.height - spec.defaultSize.h - 20, 90 + offset),
      w: spec.defaultSize.w,
      h: spec.defaultSize.h,
      params: { ...spec.defaultParams },
      showFrame: true,
    };
    commitDoc((d) => ({ ...d, nodes: [...d.nodes, newNode] }));
    setSelected({ kind: 'node', id: newNode.id });
  };

  const handleAddConnector = () => {
    const newConn: CanvasConnector = {
      id: nextUid('conn'),
      x1: 350,
      y1: 260,
      x2: 520,
      y2: 260,
      route: 'straight',
      arrowStart: 'none',
      arrowEnd: 'triangle',
      dashed: false,
      strokeWidth: 1.8,
      label: lang === 'zh' ? '机理演进' : 'Mechanism',
    };
    commitDoc((d) => ({ ...d, connectors: [...d.connectors, newConn] }));
    setSelected({ kind: 'connector', id: newConn.id });
  };

  const handleAddAnnotation = () => {
    const newAnn: CanvasAnnotation = {
      id: nextUid('ann'),
      x: 370,
      y: 235,
      w: 190,
      h: 44,
      text: lang === 'zh' ? '双击修改中文/英文标注框' : 'Double-click to edit label',
      fontSize: 10,
      bold: true,
      align: 'center',
      style: 'card',
    };
    commitDoc((d) => ({ ...d, annotations: [...d.annotations, newAnn] }));
    setSelected({ kind: 'annotation', id: newAnn.id });
  };

  const handleExportPptx = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await exportDocumentToPptxBlob(doc, lang);
      triggerBlobDownload(blob, `${doc.id || 'sci-figure'}-editable.pptx`);
      showToast(
        lang === 'zh'
          ? '已导出原生可编辑 PPTX！PowerPoint 打开双击即可改字改图形'
          : 'Exported native editable OOXML .pptx!'
      );
    } catch (err) {
      showToast(
        `${lang === 'zh' ? '导出失败：' : 'Export error: '}${
          err instanceof Error ? err.message : String(err)
        }`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportSvg = () => {
    const svg = renderDocumentToSvgString(doc, lang);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, `${doc.id || 'sci-figure'}.svg`);
    showToast(lang === 'zh' ? '已下载纯矢量 SVG (CC0)' : 'Downloaded pure vector SVG (CC0)');
  };

  const handleExportPng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await exportDocumentToPngBlob(doc, lang, 4000);
      triggerBlobDownload(blob, `${doc.id || 'sci-figure'}-600dpi.png`);
      showToast(
        lang === 'zh'
          ? '已导出 600 DPI 期刊级高清 PNG (4000×2250 px)'
          : 'Exported 600 DPI PNG (4000×2250 px)'
      );
    } catch (err) {
      showToast(
        `${lang === 'zh' ? 'PNG 导出失败：' : 'PNG error: '}${
          err instanceof Error ? err.message : String(err)
        }`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleToggleLang = () => {
    const nextLang = lang === 'zh' ? 'en' : 'zh';
    setLang(nextLang);
    // Keep current template fresh in the chosen language if user hasn't customized heavily, or update title if matching template
    const tpl = TEMPLATE_MAP[doc.id];
    if (tpl) {
      const fresh = tpl.buildDocument(nextLang);
      if (doc.nodes.length === fresh.nodes.length) {
        commitDoc((prev) => ({
          ...prev,
          title: fresh.title,
          subtitle: fresh.subtitle,
        }));
      }
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Studio Toolbar */}
      <header className="h-13 shrink-0 px-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shadow-md shadow-sky-500/20">
            <Presentation className="w-4 h-4 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-sm font-extrabold tracking-tight text-white">
                SciFigureStudio
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                CC0
              </span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 hidden xl:block">
              {lang === 'zh' ? '免费代码驱动科研绘图 · 原生可编辑 PPTX' : 'Parametric STEM Figures · Editable PPTX'}
            </div>
          </div>
        </div>

        {/* 4 Top-Journal Palettes */}
        <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 shrink-0">
          {PALETTE_LIST.map((pal) => {
            const active = doc.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => handlePaletteChange(pal.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-800 text-white border border-sky-400/50 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <span className="flex items-center -space-x-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-slate-900"
                    style={{ backgroundColor: pal.primary }}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-slate-900"
                    style={{ backgroundColor: pal.secondary }}
                  />
                </span>
                <span>{lang === 'zh' ? pal.nameZh : pal.nameEn}</span>
              </button>
            );
          })}
        </div>

        {/* Canvas Tools */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={editor.past.length === 0}
            onClick={handleUndo}
            title={lang === 'zh' ? '撤销 (Ctrl+Z)' : 'Undo'}
            className="p-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={editor.future.length === 0}
            onClick={handleRedo}
            title={lang === 'zh' ? '重做 (Ctrl+Y)' : 'Redo'}
            className="p-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 disabled:opacity-35 text-slate-200 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="w-px h-5 bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={handleAddConnector}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-3.5 h-3.5 text-sky-400" />
            <span>{lang === 'zh' ? '连线' : 'Arrow'}</span>
          </button>
          <button
            type="button"
            onClick={handleAddAnnotation}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Type className="w-3.5 h-3.5 text-emerald-400" />
            <span>{lang === 'zh' ? '标注' : 'Text'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSnapGrid((g) => !g)}
            title={lang === 'zh' ? '对齐网格开关' : 'Toggle Grid Snap'}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              snapGrid
                ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                : 'bg-slate-800/70 border-transparent text-slate-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-lg px-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Math.round((z - 0.1) * 10) / 10))}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <span className="text-[10px] font-mono text-slate-300 px-1">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.4, Math.round((z + 0.1) * 10) / 10))}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleLang}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-amber-300" />
            <span>{lang === 'zh' ? 'EN' : '中文'}</span>
          </button>
        </div>

        {/* Hero Export Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5 text-amber-300" />
            <span>SVG</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportPng}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <ImageDown className="w-3.5 h-3.5 text-emerald-300" />
            <span>600DPI</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportPptx}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-sky-400 to-indigo-400 hover:from-sky-300 hover:to-indigo-300 text-slate-950 text-xs font-bold shadow-lg shadow-sky-500/20 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'zh' ? '导出可编辑 PPTX' : 'Export PPTX'}</span>
          </button>
        </div>
      </header>

      {/* Main 3-Pane Studio */}
      <div className="flex-1 min-h-0 flex">
        <LeftCatalogPanel
          lang={lang}
          paletteId={doc.paletteId}
          activeTemplateId={doc.id}
          onAddPrimitive={handleAddPrimitive}
          onLoadTemplate={handleLoadTemplate}
        />

        <CanvasWorkspace
          doc={doc}
          lang={lang}
          zoom={zoom}
          snapGrid={snapGrid}
          selected={selected}
          onSelect={setSelected}
          onUpdateNode={(id, patch, commit = true) => {
            const fn = commit ? commitDoc : previewDoc;
            fn((d) => ({
              ...d,
              nodes: d.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
            }));
          }}
          onUpdateConnector={(id, patch, commit = true) => {
            const fn = commit ? commitDoc : previewDoc;
            fn((d) => ({
              ...d,
              connectors: d.connectors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
            }));
          }}
          onUpdateAnnotation={(id, patch, commit = true) => {
            const fn = commit ? commitDoc : previewDoc;
            fn((d) => ({
              ...d,
              annotations: d.annotations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
            }));
          }}
        />

        <RightInspectorPanel
          doc={doc}
          lang={lang}
          selected={selected}
          onUpdateDocMeta={(patch) => commitDoc((d) => ({ ...d, ...patch }))}
          onUpdateNode={(id, patch, commit = true) => {
            const fn = commit ? commitDoc : previewDoc;
            fn((d) => ({
              ...d,
              nodes: d.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
            }));
          }}
          onDuplicateNode={(id) => {
            const src = doc.nodes.find((n) => n.id === id);
            if (!src) return;
            const copy: CanvasNode = {
              ...src,
              id: nextUid('node'),
              x: Math.min(doc.width - src.w, src.x + 24),
              y: Math.min(doc.height - src.h, src.y + 24),
              params: { ...src.params },
            };
            commitDoc((d) => ({ ...d, nodes: [...d.nodes, copy] }));
            setSelected({ kind: 'node', id: copy.id });
          }}
          onDeleteNode={(id) => {
            commitDoc((d) => ({ ...d, nodes: d.nodes.filter((n) => n.id !== id) }));
            setSelected(null);
          }}
          onReorderNode={(id, dir) => {
            commitDoc((d) => {
              const idx = d.nodes.findIndex((n) => n.id === id);
              if (idx < 0) return d;
              const targetIdx = dir === 'up' ? Math.min(d.nodes.length - 1, idx + 1) : Math.max(0, idx - 1);
              if (idx === targetIdx) return d;
              const copy = [...d.nodes];
              const [item] = copy.splice(idx, 1);
              copy.splice(targetIdx, 0, item);
              return { ...d, nodes: copy };
            });
          }}
          onUpdateConnector={(id, patch, commit = true) => {
            const fn = commit ? commitDoc : previewDoc;
            fn((d) => ({
              ...d,
              connectors: d.connectors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
            }));
          }}
          onDeleteConnector={(id) => {
            commitDoc((d) => ({ ...d, connectors: d.connectors.filter((c) => c.id !== id) }));
            setSelected(null);
          }}
          onUpdateAnnotation={(id, patch, commit = true) => {
            const fn = commit ? commitDoc : previewDoc;
            fn((d) => ({
              ...d,
              annotations: d.annotations.map((a) => (a.id === id ? { ...a, ...patch } : a)),
            }));
          }}
          onDeleteAnnotation={(id) => {
            commitDoc((d) => ({
              ...d,
              annotations: d.annotations.filter((a) => a.id !== id),
            }));
            setSelected(null);
          }}
          onAddConnector={handleAddConnector}
          onAddAnnotation={handleAddAnnotation}
        />
      </div>

      {/* Export Toast Notification */}
      {exportStatus && (
        <div className="fixed bottom-12 right-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 border border-sky-500/50 text-xs font-semibold text-sky-200 shadow-2xl">
          {exportStatus}
        </div>
      )}
    </div>
  );
}

export default App;
