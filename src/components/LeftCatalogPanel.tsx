import React, { useMemo, useState } from 'react';
import { LayoutTemplate, Plus, Puzzle, Search } from 'lucide-react';
import { JOURNAL_PALETTES } from '../palettes/journalPalettes';
import { PRIMITIVE_REGISTRY, TRACK_META } from '../primitives';
import { FIGURE_TEMPLATES } from '../templates/figureTemplates';
import { PaletteId, PrimitiveSpec, TrackId } from '../types/scene';
import { VectorElementSvg } from './VectorElementSvg';

interface LeftCatalogPanelProps {
  lang: 'zh' | 'en';
  paletteId: PaletteId;
  activeTemplateId: string;
  onAddPrimitive: (spec: PrimitiveSpec) => void;
  onLoadTemplate: (templateId: string) => void;
}

export const LeftCatalogPanel: React.FC<LeftCatalogPanelProps> = ({
  lang,
  paletteId,
  activeTemplateId,
  onAddPrimitive,
  onLoadTemplate,
}) => {
  const [tab, setTab] = useState<'primitives' | 'templates'>('primitives');
  const [trackFilter, setTrackFilter] = useState<'all' | TrackId>('all');
  const [query, setQuery] = useState('');

  const palette = JOURNAL_PALETTES[paletteId];

  const filteredPrimitives = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRIMITIVE_REGISTRY.filter((p) => {
      if (trackFilter !== 'all' && p.track !== trackFilter) return false;
      if (!q) return true;
      return (
        p.nameZh.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.summaryZh.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [trackFilter, query]);

  const tracks: Array<{ id: 'all' | TrackId; label: string }> = [
    { id: 'all', label: lang === 'zh' ? `全部 (${PRIMITIVE_REGISTRY.length})` : `All (${PRIMITIVE_REGISTRY.length})` },
    { id: 'polymer', label: lang === 'zh' ? TRACK_META.polymer.shortZh : TRACK_META.polymer.shortEn },
    { id: 'characterization', label: lang === 'zh' ? TRACK_META.characterization.shortZh : TRACK_META.characterization.shortEn },
    { id: 'mechanics', label: lang === 'zh' ? TRACK_META.mechanics.shortZh : TRACK_META.mechanics.shortEn },
    { id: 'ai', label: lang === 'zh' ? TRACK_META.ai.shortZh : TRACK_META.ai.shortEn },
  ];

  return (
    <aside className="w-[280px] shrink-0 bg-slate-900/90 border-r border-slate-800 flex flex-col h-full overflow-hidden">
      {/* Top Tabs */}
      <div className="p-2.5 border-b border-slate-800 grid grid-cols-2 gap-1.5 bg-slate-950/50">
        <button
          type="button"
          onClick={() => setTab('primitives')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            tab === 'primitives'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
          }`}
        >
          <Puzzle className="w-3.5 h-3.5" />
          <span>{lang === 'zh' ? `科研积木 (${PRIMITIVE_REGISTRY.length})` : `Blocks (${PRIMITIVE_REGISTRY.length})`}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('templates')}
          className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            tab === 'templates'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
          }`}
        >
          <LayoutTemplate className="w-3.5 h-3.5" />
          <span>{lang === 'zh' ? `整图模板 (${FIGURE_TEMPLATES.length})` : `Templates (${FIGURE_TEMPLATES.length})`}</span>
        </button>
      </div>

      {tab === 'primitives' ? (
        <>
          {/* Search & Track Pills */}
          <div className="p-2.5 border-b border-slate-800/80 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'zh' ? '搜索图元，如 XRD、轴承、片晶...' : 'Search XRD, bearing, transformer...'}
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500/60"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {tracks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTrackFilter(t.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    trackFilter === t.id
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primitive Cards */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {filteredPrimitives.map((spec) => {
              const previewW = spec.defaultSize.w;
              const previewH = spec.defaultSize.h;
              const previewElems = spec.build({
                x: 0,
                y: 0,
                w: previewW,
                h: previewH,
                params: spec.defaultParams,
                palette,
                accentColor: palette.primary,
                lang,
              });
              const trackMeta = TRACK_META[spec.track];

              return (
                <div
                  key={spec.id}
                  className="group rounded-xl border border-slate-800 bg-slate-950/75 hover:border-sky-500/50 hover:bg-slate-900/90 transition-all overflow-hidden"
                >
                  <div
                    className="h-[104px] w-full flex items-center justify-center p-1.5 border-b border-slate-800/70"
                    style={{ backgroundColor: palette.canvasBg }}
                  >
                    <svg
                      viewBox={`0 0 ${previewW} ${previewH}`}
                      className="w-full h-full max-h-[92px]"
                    >
                      <VectorElementSvg elements={previewElems} idPrefix={`thumb-${spec.id}`} />
                    </svg>
                  </div>

                  <div className="p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {lang === 'zh' ? spec.nameZh : spec.nameEn}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {lang === 'zh' ? trackMeta.shortZh : trackMeta.shortEn}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {spec.paramDefs.length} {lang === 'zh' ? '参数' : 'params'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddPrimitive(spec)}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500 text-sky-300 hover:text-slate-950 border border-sky-500/30 text-[11px] font-semibold transition-colors cursor-pointer"
                      title={lang === 'zh' ? '添加到画布' : 'Add to Canvas'}
                    >
                      <Plus className="w-3 h-3" />
                      <span>{lang === 'zh' ? '添加' : 'Add'}</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredPrimitives.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">
                {lang === 'zh' ? '没有匹配的科研图元' : 'No matching primitives'}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
          <div className="px-1 text-[11px] text-slate-400 leading-relaxed">
            {lang === 'zh'
              ? '内置 5 套组会 / 论文整图模板，点击一键载入画布，可继续拖改积木、调参并导出原生可编辑 PPTX。'
              : '5 ready-to-publish figure templates. Click to load onto canvas and export as editable OOXML PPTX.'}
          </div>

          {FIGURE_TEMPLATES.map((tpl) => {
            const isActive = tpl.id === activeTemplateId;
            return (
              <div
                key={tpl.id}
                className={`rounded-xl border p-3 transition-all ${
                  isActive
                    ? 'border-emerald-500/60 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                    {lang === 'zh' ? tpl.categoryZh : tpl.categoryEn}
                  </span>
                  {isActive && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                      {lang === 'zh' ? '当前画布' : 'Active'}
                    </span>
                  )}
                </div>

                <h3 className="text-xs font-bold text-slate-100 mt-2">
                  {lang === 'zh' ? tpl.nameZh : tpl.nameEn}
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  {lang === 'zh' ? tpl.descriptionZh : tpl.descriptionEn}
                </p>

                <button
                  type="button"
                  onClick={() => onLoadTemplate(tpl.id)}
                  className="mt-2.5 w-full py-1.5 px-2.5 rounded-lg bg-slate-800 hover:bg-emerald-500 text-slate-200 hover:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {lang === 'zh' ? '一键载入此模板' : 'Load Template'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
