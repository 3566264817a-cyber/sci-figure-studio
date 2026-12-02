import { JOURNAL_PALETTES } from '../palettes/journalPalettes';
import { PRIMITIVE_MAP, renderPrimitive } from '../primitives';
import { round2 } from '../primitives/mathHelpers';
import {
  CanvasAnnotation,
  CanvasConnector,
  CanvasDocument,
  CanvasNode,
  JournalPalette,
  PathCommand,
  VectorElement,
} from '../types/scene';

export interface CompiledSceneStats {
  totalElements: number;
  shapeCount: number;
  pathCount: number;
  lineCount: number;
  textCount: number;
  rasterImageCount: number; // Always 0: 100% native vector OOXML
}

export function compileConnectorElements(
  conn: CanvasConnector,
  palette: JournalPalette
): VectorElement[] {
  const elems: VectorElement[] = [];
  const color = conn.color || palette.ink;
  const sw = Math.max(0.8, conn.strokeWidth || 1.6);
  const dashArray = conn.dashed ? '5 3' : undefined;
  const { x1, y1, x2, y2 } = conn;

  if (conn.route === 'straight') {
    elems.push({
      kind: 'line',
      x1: round2(x1),
      y1: round2(y1),
      x2: round2(x2),
      y2: round2(y2),
      stroke: color,
      strokeWidth: sw,
      dashArray,
      arrowStart: conn.arrowStart,
      arrowEnd: conn.arrowEnd,
      objectName: `Connector ${conn.id}`,
    });
  } else if (conn.route === 'elbow') {
    const midX = round2((x1 + x2) / 2);
    elems.push({
      kind: 'polygon',
      closed: false,
      points: [
        { x: round2(x1), y: round2(y1) },
        { x: midX, y: round2(y1) },
        { x: midX, y: round2(y2) },
        { x: round2(x2), y: round2(y2) },
      ],
      stroke: color,
      strokeWidth: sw,
      dashArray,
      arrowStart: conn.arrowStart,
      arrowEnd: conn.arrowEnd,
      objectName: `Elbow Connector ${conn.id}`,
    });
  } else {
    // Smooth horizontal-first or vertical-first S-curve cubic Bezier
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const commands: PathCommand[] =
      dx >= dy
        ? [
            { type: 'M', x: round2(x1), y: round2(y1) },
            {
              type: 'C',
              x1: round2(x1 + (x2 - x1) * 0.5),
              y1: round2(y1),
              x2: round2(x1 + (x2 - x1) * 0.5),
              y2: round2(y2),
              x: round2(x2),
              y: round2(y2),
            },
          ]
        : [
            { type: 'M', x: round2(x1), y: round2(y1) },
            {
              type: 'C',
              x1: round2(x1),
              y1: round2(y1 + (y2 - y1) * 0.5),
              x2: round2(x2),
              y2: round2(y1 + (y2 - y1) * 0.5),
              x: round2(x2),
              y: round2(y2),
            },
          ];

    elems.push({
      kind: 'path',
      commands,
      stroke: color,
      strokeWidth: sw,
      dashArray,
      objectName: `Curved Connector ${conn.id}`,
    });

    // Add explicit vector arrowhead segments for curved Bezier endpoints so SVG & PPTX match cleanly
    const addEndTip = (tx: number, ty: number, dirX: number, dirY: number, style: string) => {
      if (style === 'none') return;
      const len = Math.hypot(dirX, dirY) || 1;
      const ux = dirX / len;
      const uy = dirY / len;
      const px = -uy;
      const py = ux;
      const tipLen = 7 + sw;
      const wing = 3.6 + sw * 0.5;
      elems.push({
        kind: 'polygon',
        closed: style !== 'open',
        points: [
          { x: round2(tx - ux * tipLen + px * wing), y: round2(ty - uy * tipLen + py * wing) },
          { x: round2(tx), y: round2(ty) },
          { x: round2(tx - ux * tipLen - px * wing), y: round2(ty - uy * tipLen - py * wing) },
        ],
        fill: style === 'open' ? undefined : color,
        stroke: color,
        strokeWidth: style === 'open' ? sw : 0.8,
      });
    };

    const endDx = dx >= dy ? x2 - x1 : 0;
    const endDy = dx >= dy ? 0 : y2 - y1;
    addEndTip(x2, y2, endDx || 1, endDy, conn.arrowEnd);
    addEndTip(x1, y1, -(endDx || 1), -endDy, conn.arrowStart);
  }

  if (conn.label && conn.label.trim().length > 0) {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const lblW = Math.min(130, Math.max(48, conn.label.length * 7.2 + 14));
    elems.push({
      kind: 'text',
      x: round2(mx - lblW / 2),
      y: round2(my - 9),
      w: round2(lblW),
      h: 18,
      text: conn.label,
      fontSize: 8.5,
      fontWeight: 'semibold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
      bgFill: palette.canvasBg,
      bgOpacity: 0.92,
      bgStroke: palette.cardBorder,
      bgStrokeWidth: 0.7,
      bgRx: 4,
      objectName: `Connector Label: ${conn.label}`,
    });
  }

  return elems;
}

export function compileAnnotationElements(
  ann: CanvasAnnotation,
  palette: JournalPalette
): VectorElement[] {
  const textCol = ann.color || palette.ink;
  let bgFill: string | undefined;
  let bgStroke: string | undefined;
  let bgStrokeWidth: number | undefined;
  let bgRx: number | undefined;

  if (ann.style === 'card') {
    bgFill = ann.bgColor || palette.cardBg;
    bgStroke = palette.cardBorder;
    bgStrokeWidth = 1;
    bgRx = 5;
  } else if (ann.style === 'badge') {
    bgFill = ann.bgColor || palette.primary;
    bgStroke = ann.bgColor || palette.primary;
    bgStrokeWidth = 1;
    bgRx = 6;
  }

  const resolvedTextColor =
    ann.style === 'badge' && !ann.color
      ? '#FFFFFF'
      : textCol;

  return [
    {
      kind: 'text',
      x: round2(ann.x),
      y: round2(ann.y),
      w: round2(ann.w),
      h: round2(ann.h),
      text: ann.text,
      fontSize: ann.fontSize,
      fontWeight: ann.bold ? 'bold' : 'normal',
      fontStyle: ann.italic ? 'italic' : 'normal',
      color: resolvedTextColor,
      align: ann.align,
      valign: 'middle',
      bgFill,
      bgOpacity: ann.style === 'badge' ? 0.92 : 0.96,
      bgStroke,
      bgStrokeWidth,
      bgRx,
      objectName: `Text: ${ann.text.slice(0, 24)}`,
    },
  ];
}

export function compileNodeElements(
  node: CanvasNode,
  palette: JournalPalette,
  lang: 'zh' | 'en'
): VectorElement[] {
  const elems: VectorElement[] = [];
  const accentColor = node.accentOverride || palette.primary;

  if (node.showFrame !== false) {
    elems.push({
      kind: 'rect',
      x: round2(node.x),
      y: round2(node.y),
      w: round2(node.w),
      h: round2(node.h),
      rx: 8,
      fill: palette.cardBg,
      fillOpacity: 0.92,
      stroke: palette.cardBorder,
      strokeWidth: 1,
      objectName: `Block Frame (${PRIMITIVE_MAP[node.primitiveId]?.nameEn ?? node.primitiveId})`,
    });
  }

  elems.push(
    ...renderPrimitive(node.primitiveId, {
      x: node.x,
      y: node.y,
      w: node.w,
      h: node.h,
      params: node.params,
      palette,
      accentColor,
      lang,
      customTitle: node.customTitle,
    })
  );

  return elems;
}

export function compileDocumentToElements(
  doc: CanvasDocument,
  lang: 'zh' | 'en'
): { palette: JournalPalette; elements: VectorElement[]; stats: CompiledSceneStats } {
  const palette = JOURNAL_PALETTES[doc.paletteId] || JOURNAL_PALETTES.nature;
  const elements: VectorElement[] = [];

  // Slide Title & Subtitle Banner
  if (doc.title.trim()) {
    elements.push({
      kind: 'text',
      x: 24,
      y: 12,
      w: doc.width - 48,
      h: 22,
      text: doc.title,
      fontSize: 15,
      fontWeight: 'bold',
      color: palette.ink,
      align: 'left',
      valign: 'middle',
      objectName: 'Slide Title',
    });
  }
  if (doc.subtitle.trim()) {
    elements.push({
      kind: 'text',
      x: 24,
      y: 33,
      w: doc.width - 48,
      h: 14,
      text: doc.subtitle,
      fontSize: 9.5,
      color: palette.mutedInk,
      align: 'left',
      valign: 'middle',
      objectName: 'Slide Subtitle',
    });
  }

  // Nodes
  for (const node of doc.nodes) {
    elements.push(...compileNodeElements(node, palette, lang));
  }

  // Connectors
  for (const conn of doc.connectors) {
    elements.push(...compileConnectorElements(conn, palette));
  }

  // Annotations
  for (const ann of doc.annotations) {
    elements.push(...compileAnnotationElements(ann, palette));
  }

  let shapeCount = 0;
  let pathCount = 0;
  let lineCount = 0;
  let textCount = 0;
  for (const el of elements) {
    if (el.kind === 'rect' || el.kind === 'ellipse') shapeCount++;
    else if (el.kind === 'path' || el.kind === 'polygon') pathCount++;
    else if (el.kind === 'line') lineCount++;
    else if (el.kind === 'text') {
      textCount++;
      if (el.bgFill || el.bgStroke) shapeCount++;
    }
  }

  return {
    palette,
    elements,
    stats: {
      totalElements: elements.length,
      shapeCount,
      pathCount,
      lineCount,
      textCount,
      rasterImageCount: 0,
    },
  };
}
