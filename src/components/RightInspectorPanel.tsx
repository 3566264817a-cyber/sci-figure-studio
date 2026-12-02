import React, { useMemo } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FileCheck2,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
} from 'lucide-react';
import { compileDocumentToElements } from '../export/sceneCompiler';
import { JOURNAL_PALETTES } from '../palettes/journalPalettes';
import { PRIMITIVE_MAP, TRACK_META } from '../primitives';
import {
  AnnotationStyle,
  ArrowStyle,
  CanvasAnnotation,
  CanvasConnector,
  CanvasDocument,
  CanvasNode,
  ConnectorRoute,
} from '../types/scene';
import { SelectedEntity } from './CanvasWorkspace';

interface RightInspectorPanelProps {
  doc: CanvasDocument;
  lang: 'zh' | 'en';
  selected: SelectedEntity;
  onUpdateDocMeta: (patch: Partial<Pick<CanvasDocument, 'title' | 'subtitle'>>) => void;
  onUpdateNode: (id: string, patch: Partial<CanvasNode>, commit?: boolean) => void;
  onDuplicateNode: (id: string) => void;
  onDeleteNode: (id: string) => void;
  onReorderNode: (id: string, dir: 'up' | 'down') => void;
  onUpdateConnector: (id: string, patch: Partial<CanvasConnector>, commit?: boolean) => void;
  onDeleteConnector: (id: string) => void;
  onUpdateAnnotation: (id: string, patch: Partial<CanvasAnnotation>, commit?: boolean) => void;
  onDeleteAnnotation: (id: string) => void;
  onAddConnector: () => void;
  onAddAnnotation: () => void;
}

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  doc,
  lang,
  selected,
  onUpdateDocMeta,
  onUpdateNode,
  onDuplicateNode,
  onDeleteNode,
  onReorderNode,
  onUpdateConnector,
  onDeleteConnector,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onAddConnector,
  onAddAnnotation,
}) => {
  const palette = JOURNAL_PALETTES[doc.paletteId];
  const { stats } = useMemo(() => compileDocumentToElements(doc, lang), [doc, lang]);

  const selectedNode =
    selected?.kind === 'node' ? doc.nodes.find((n) => n.id === selected.id) : undefined;
  const selectedSpec = selectedNode ? PRIMITIVE_MAP[selectedNode.primitiveId] : undefined;

  const selectedConn =
    selected?.kind === 'connector'
      ? doc.connectors.find((c) => c.id === selected.id)
      : undefined;

  const selectedAnn =
    selected?.kind === 'annotation'
      ? doc.annotations.find((a) => a.id === selected.id)
      : undefined;

  const accentSwatches = [
    { label: lang === 'zh' ? '主题默认' : 'Default', color: undefined },
    { label: 'Primary', color: palette.primary },
    { label: 'Secondary', color: palette.secondary },
    { label: 'Tertiary', color: palette.tertiary },
    { label: 'Quaternary', color: palette.quaternary },
    { label: 'Highlight', color: palette.highlight },
  ];

  return (
    <aside className="w-[312px] shrink-0 bg-slate-900/90 border-l border-slate-800 flex flex-col h-full overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
          <Sliders className="w-3.5 h-3.5 text-sky-400" />
          <span>
            {selectedNode
              ? lang === 'zh'
                ? '图元实时参数引擎'
                : 'Primitive Parameters'
              : selectedConn
              ? lang === 'zh'
                ? '连接箭头属性'
                : 'Connector Properties'
              : selectedAnn
              ? lang === 'zh'
                ? '可编辑标注框属性'
                : 'Annotation Properties'
              : lang === 'zh'
              ? '画布信息与 PPTX 体检'
              : 'Slide & OOXML Audit'}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* CASE 1: NODE SELECTED */}
        {selectedNode && selectedSpec && (
          <>
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 font-semibold">
                  {lang === 'zh'
                    ? TRACK_META[selectedSpec.track].labelZh
                    : TRACK_META[selectedSpec.track].labelEn}
                </span>
                {selectedSpec.formulaNote && (
                  <span className="text-[10px] font-mono text-amber-300/90">
                    {selectedSpec.formulaNote}
                  </span>
                )}
              </div>
              <h3 className="text-xs font-bold text-slate-100">
                {lang === 'zh' ? selectedSpec.nameZh : selectedSpec.nameEn}
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {lang === 'zh' ? selectedSpec.summaryZh : selectedSpec.summaryEn}
              </p>
            </div>

            {/* Editable Caption inside Block */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-300">
                {lang === 'zh' ? '积木标题（PPT 可双击改字）' : 'Block Caption (Editable in PPTX)'}
              </label>
              <input
                type="text"
                value={selectedNode.customTitle ?? ''}
                onChange={(e) =>
                  onUpdateNode(selectedNode.id, { customTitle: e.target.value }, true)
                }
                placeholder={lang === 'zh' ? selectedSpec.nameZh : selectedSpec.nameEn}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500/60"
              />
            </div>

            {/* 3-5 Parametric Sliders / Selectors */}
            <div className="space-y-3 rounded-xl bg-slate-950/60 border border-slate-800/80 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-200">
                  {lang === 'zh' ? '数学驱动参数调校' : 'Mathematical Parameters'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(
                      selectedNode.id,
                      { params: { ...selectedSpec.defaultParams } },
                      true
                    )
                  }
                  className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-sky-300 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{lang === 'zh' ? '恢复默认' : 'Reset'}</span>
                </button>
              </div>

              {selectedSpec.paramDefs.map((pd) => {
                const rawVal = selectedNode.params[pd.key] ?? selectedSpec.defaultParams[pd.key];
                if (pd.type === 'select' && pd.options) {
                  return (
                    <div key={pd.key} className="space-y-1">
                      <label className="block text-[11px] text-slate-300">
                        {lang === 'zh' ? pd.labelZh : pd.labelEn}
                      </label>
                      <select
                        value={String(rawVal)}
                        onChange={(e) =>
                          onUpdateNode(
                            selectedNode.id,
                            { params: { ...selectedNode.params, [pd.key]: e.target.value } },
                            true
                          )
                        }
                        className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-900 border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-500"
                      >
                        {pd.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {lang === 'zh' ? opt.labelZh : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                const numVal = Number(rawVal);
                return (
                  <div key={pd.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">{lang === 'zh' ? pd.labelZh : pd.labelEn}</span>
                      <span className="font-mono font-semibold text-sky-300">
                        {numVal}
                        {pd.unit ?? ''}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={pd.min ?? 0}
                      max={pd.max ?? 100}
                      step={pd.step ?? 1}
                      value={numVal}
                      onChange={(e) =>
                        onUpdateNode(
                          selectedNode.id,
                          {
                            params: {
                              ...selectedNode.params,
                              [pd.key]: Number(e.target.value),
                            },
                          },
                          true
                        )
                      }
                      className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            {/* Accent Color Override & Card Toggle */}
            <div className="space-y-2">
              <span className="block text-[11px] font-semibold text-slate-300">
                {lang === 'zh' ? '主色调覆盖' : 'Accent Color'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {accentSwatches.map((sw, idx) => {
                  const active = (selectedNode.accentOverride ?? undefined) === sw.color;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onUpdateNode(selectedNode.id, { accentOverride: sw.color }, true)
                      }
                      className={`px-2 py-1 rounded-md text-[10px] font-medium border flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {sw.color && (
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block"
                          style={{ backgroundColor: sw.color }}
                        />
                      )}
                      <span>{sw.label}</span>
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center justify-between pt-1 text-xs text-slate-300 cursor-pointer">
                <span>{lang === 'zh' ? '显示积木背景边框卡' : 'Show Card Frame'}</span>
                <input
                  type="checkbox"
                  checked={selectedNode.showFrame !== false}
                  onChange={(e) =>
                    onUpdateNode(selectedNode.id, { showFrame: e.target.checked }, true)
                  }
                  className="rounded border-slate-700 accent-sky-500"
                />
              </label>
            </div>

            {/* Position / Size & Actions */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['X', 'x'],
                  ['Y', 'y'],
                  ['W', 'w'],
                  ['H', 'h'],
                ] as const
              ).map(([lbl, key]) => (
                <label key={key} className="block">
                  <span className="text-[10px] text-slate-400">{lbl}</span>
                  <input
                    type="number"
                    value={Math.round(selectedNode[key])}
                    onChange={(e) =>
                      onUpdateNode(
                        selectedNode.id,
                        { [key]: Math.max(key === 'w' || key === 'h' ? 80 : 0, Number(e.target.value)) },
                        true
                      )
                    }
                    className="w-full mt-0.5 px-1.5 py-1 text-[11px] font-mono rounded bg-slate-950 border border-slate-800 text-slate-200"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onReorderNode(selectedNode.id, 'up')}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>{lang === 'zh' ? '上移一层' : 'Forward'}</span>
              </button>
              <button
                type="button"
                onClick={() => onReorderNode(selectedNode.id, 'down')}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>{lang === 'zh' ? '下移一层' : 'Backward'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicateNode(selectedNode.id)}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-xs text-sky-300 border border-sky-500/30 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{lang === 'zh' ? '复制积木' : 'Duplicate'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteNode(selectedNode.id)}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs text-rose-300 border border-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'zh' ? '删除积木' : 'Delete'}</span>
              </button>
            </div>
          </>
        )}

        {/* CASE 2: CONNECTOR SELECTED */}
        {selectedConn && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-300">
                {lang === 'zh' ? '连线说明文字（可选）' : 'Midpoint Label'}
              </label>
              <input
                type="text"
                value={selectedConn.label ?? ''}
                onChange={(e) =>
                  onUpdateConnector(selectedConn.id, { label: e.target.value }, true)
                }
                placeholder={lang === 'zh' ? '例如：催化反应 / 数据回传' : 'e.g. Reaction / Feedback'}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-300">
                {lang === 'zh' ? '走线路径形态' : 'Route Style'}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['straight', lang === 'zh' ? '直线' : 'Straight'],
                    ['elbow', lang === 'zh' ? '直角折线' : 'Elbow'],
                    ['curved', lang === 'zh' ? '平滑曲线' : 'Curved'],
                  ] as Array<[ConnectorRoute, string]>
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onUpdateConnector(selectedConn.id, { route: val }, true)}
                    className={`py-1.5 text-[11px] rounded-lg border cursor-pointer ${
                      selectedConn.route === val
                        ? 'bg-sky-500/20 border-sky-500/60 text-sky-300 font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-300">{lang === 'zh' ? '起点箭头' : 'Start Arrow'}</span>
                <select
                  value={selectedConn.arrowStart}
                  onChange={(e) =>
                    onUpdateConnector(selectedConn.id, { arrowStart: e.target.value as ArrowStyle }, true)
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                >
                  <option value="none">{lang === 'zh' ? '无' : 'None'}</option>
                  <option value="triangle">{lang === 'zh' ? '实心三角' : 'Triangle'}</option>
                  <option value="stealth">{lang === 'zh' ? '燕尾箭头' : 'Stealth'}</option>
                  <option value="open">{lang === 'zh' ? '开放箭头' : 'Open'}</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-slate-300">{lang === 'zh' ? '终点箭头' : 'End Arrow'}</span>
                <select
                  value={selectedConn.arrowEnd}
                  onChange={(e) =>
                    onUpdateConnector(selectedConn.id, { arrowEnd: e.target.value as ArrowStyle }, true)
                  }
                  className="w-full px-2 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                >
                  <option value="triangle">{lang === 'zh' ? '实心三角' : 'Triangle'}</option>
                  <option value="stealth">{lang === 'zh' ? '燕尾箭头' : 'Stealth'}</option>
                  <option value="open">{lang === 'zh' ? '开放箭头' : 'Open'}</option>
                  <option value="none">{lang === 'zh' ? '无' : 'None'}</option>
                </select>
              </label>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>{lang === 'zh' ? '线条粗细' : 'Line Width'}</span>
                <span className="font-mono text-sky-300">{selectedConn.strokeWidth}pt</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={4}
                step={0.2}
                value={selectedConn.strokeWidth}
                onChange={(e) =>
                  onUpdateConnector(selectedConn.id, { strokeWidth: Number(e.target.value) }, true)
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>{lang === 'zh' ? '虚线引导样式' : 'Dashed Line'}</span>
              <input
                type="checkbox"
                checked={selectedConn.dashed}
                onChange={(e) =>
                  onUpdateConnector(selectedConn.id, { dashed: e.target.checked }, true)
                }
              />
            </label>

            <button
              type="button"
              onClick={() => onDeleteConnector(selectedConn.id)}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs text-rose-300 border border-rose-500/30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? '删除连接箭头' : 'Delete Connector'}</span>
            </button>
          </div>
        )}

        {/* CASE 3: ANNOTATION SELECTED */}
        {selectedAnn && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-300">
                {lang === 'zh' ? '标注文本内容（支持中/英与换行）' : 'Annotation Text'}
              </label>
              <textarea
                rows={4}
                value={selectedAnn.text}
                onChange={(e) =>
                  onUpdateAnnotation(selectedAnn.id, { text: e.target.value }, true)
                }
                className="w-full px-2.5 py-2 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-sky-500/60"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-300">
                {lang === 'zh' ? '标注框外观' : 'Box Style'}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['plain', lang === 'zh' ? '无框文字' : 'Plain'],
                    ['card', lang === 'zh' ? '卡片边框' : 'Card'],
                    ['badge', lang === 'zh' ? '重点徽章' : 'Badge'],
                  ] as Array<[AnnotationStyle, string]>
                ).map(([st, lbl]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateAnnotation(selectedAnn.id, { style: st }, true)}
                    className={`py-1.5 text-[11px] rounded-lg border cursor-pointer ${
                      selectedAnn.style === st
                        ? 'bg-sky-500/20 border-sky-500/60 text-sky-300 font-semibold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>{lang === 'zh' ? '字体大小' : 'Font Size'}</span>
                <span className="font-mono text-sky-300">{selectedAnn.fontSize}pt</span>
              </div>
              <input
                type="range"
                min={7}
                max={22}
                step={0.5}
                value={selectedAnn.fontSize}
                onChange={(e) =>
                  onUpdateAnnotation(selectedAnn.id, { fontSize: Number(e.target.value) }, true)
                }
                className="w-full h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateAnnotation(selectedAnn.id, { bold: !selectedAnn.bold }, true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  selectedAnn.bold
                    ? 'bg-sky-500/20 border-sky-500/60 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                B
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateAnnotation(selectedAnn.id, { italic: !selectedAnn.italic }, true)
                }
                className={`px-3 py-1.5 rounded-lg text-xs italic border cursor-pointer ${
                  selectedAnn.italic
                    ? 'bg-sky-500/20 border-sky-500/60 text-sky-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                I
              </button>
              {(['left', 'center', 'right'] as const).map((al) => (
                <button
                  key={al}
                  type="button"
                  onClick={() => onUpdateAnnotation(selectedAnn.id, { align: al }, true)}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] border cursor-pointer ${
                    selectedAnn.align === al
                      ? 'bg-sky-500/20 border-sky-500/60 text-sky-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {al}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onDeleteAnnotation(selectedAnn.id)}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-xs text-rose-300 border border-rose-500/30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? '删除标注框' : 'Delete Annotation'}</span>
            </button>
          </div>
        )}

        {/* CASE 4: CANVAS OVERVIEW */}
        {!selectedNode && !selectedConn && !selectedAnn && (
          <>
            <div className="space-y-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  {lang === 'zh' ? '论文整图主标题' : 'Figure Title'}
                </label>
                <input
                  type="text"
                  value={doc.title}
                  onChange={(e) => onUpdateDocMeta({ title: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-sky-500/60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">
                  {lang === 'zh' ? '机理副标题 / 图注摘要' : 'Subtitle / Caption'}
                </label>
                <textarea
                  rows={2}
                  value={doc.subtitle}
                  onChange={(e) => onUpdateDocMeta({ subtitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-sky-500/60"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onAddConnector}
                className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-sky-400" />
                <span>{lang === 'zh' ? '加箭头连线' : 'Add Arrow'}</span>
              </button>
              <button
                type="button"
                onClick={onAddAnnotation}
                className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>{lang === 'zh' ? '加标注文本框' : 'Add Textbox'}</span>
              </button>
            </div>

            {/* Live OOXML Native Editability Telemetry */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <FileCheck2 className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'zh'
                    ? 'PPTX 原生可编辑体检（100% 矢量）'
                    : 'Native OOXML Editability Audit'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-950/70 p-2 border border-slate-800/80">
                  <div className="text-slate-400">{lang === 'zh' ? '原生几何/椭圆' : 'Native Shapes'}</div>
                  <div className="text-sm font-mono font-bold text-sky-300">{stats.shapeCount}</div>
                </div>
                <div className="rounded-lg bg-slate-950/70 p-2 border border-slate-800/80">
                  <div className="text-slate-400">{lang === 'zh' ? '贝塞尔自由曲线' : 'CustGeom Paths'}</div>
                  <div className="text-sm font-mono font-bold text-emerald-300">{stats.pathCount}</div>
                </div>
                <div className="rounded-lg bg-slate-950/70 p-2 border border-slate-800/80">
                  <div className="text-slate-400">{lang === 'zh' ? '连接线/矢量箭矢' : 'Lines & Arrows'}</div>
                  <div className="text-sm font-mono font-bold text-amber-300">{stats.lineCount}</div>
                </div>
                <div className="rounded-lg bg-slate-950/70 p-2 border border-slate-800/80">
                  <div className="text-slate-400">{lang === 'zh' ? '可双击编辑文本' : 'Editable Texts'}</div>
                  <div className="text-sm font-mono font-bold text-purple-300">{stats.textCount}</div>
                </div>
              </div>

              <div className="text-[11px] text-emerald-200/80 leading-relaxed">
                {lang === 'zh'
                  ? `含 ${stats.rasterImageCount} 张位图截图。导出后用 PowerPoint / WPS 打开，每个原子、晶面、箭头与中英文公式都能直接点击拖拽和双击改字！`
                  : `${stats.rasterImageCount} raster screenshots embedded. Every shape, Bezier path, arrow, and text label is natively editable in PowerPoint.`}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
