import type PptxGenJS from 'pptxgenjs';
import {
  ArrowStyle,
  CanvasDocument,
  PathCommand,
  VectorElement,
} from '../types/scene';
import { compileDocumentToElements } from './sceneCompiler';

/** 1 inch = 72 pt -> 960pt x 540pt maps 1:1 to 13.3333" x 7.5" (LAYOUT_WIDE) */
const PT_PER_INCH = 72;

function toInch(pt: number): number {
  if (!Number.isFinite(pt)) return 0;
  return Math.round((pt / PT_PER_INCH) * 10000) / 10000;
}

function toHex6(color: string | undefined, fallback = '0F172A'): string {
  if (!color || color === 'none') return fallback;
  const clean = color.replace('#', '').trim().toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return clean;
  if (/^[0-9A-F]{3}$/.test(clean)) {
    return clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return fallback;
}

function toTransparency(opacity: number | undefined): number {
  if (opacity === undefined || !Number.isFinite(opacity)) return 0;
  return Math.round(Math.max(0, Math.min(1, 1 - opacity)) * 100);
}

function mapArrowType(
  style: ArrowStyle | undefined
): 'none' | 'arrow' | 'stealth' | 'triangle' | undefined {
  if (!style || style === 'none') return undefined;
  if (style === 'open') return 'arrow';
  if (style === 'stealth') return 'stealth';
  return 'triangle';
}

function mapDashType(dashArray: string | undefined): 'solid' | 'dash' | 'sysDot' | undefined {
  if (!dashArray) return undefined;
  const nums = dashArray
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (nums.length > 0 && nums[0] <= 2.2) return 'sysDot';
  return 'dash';
}

function computePathBounds(commands: PathCommand[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const pushPt = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  for (const cmd of commands) {
    if (cmd.type === 'M' || cmd.type === 'L') {
      pushPt(cmd.x, cmd.y);
    } else if (cmd.type === 'Q') {
      pushPt(cmd.cx, cmd.cy);
      pushPt(cmd.x, cmd.y);
    } else if (cmd.type === 'C') {
      pushPt(cmd.x1, cmd.y1);
      pushPt(cmd.x2, cmd.y2);
      pushPt(cmd.x, cmd.y);
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 10, maxY: 10 };
  }
  return { minX, minY, maxX, maxY };
}

function buildLineProps(
  stroke: string | undefined,
  strokeWidth: number | undefined,
  dashArray?: string,
  arrowStart?: ArrowStyle,
  arrowEnd?: ArrowStyle
): PptxGenJS.ShapeLineProps {
  if (!stroke || stroke === 'none') {
    return { type: 'none' };
  }
  return {
    type: 'solid',
    color: toHex6(stroke),
    width: Math.max(0.5, strokeWidth ?? 1),
    dashType: mapDashType(dashArray),
    beginArrowType: mapArrowType(arrowStart),
    endArrowType: mapArrowType(arrowEnd),
  };
}

function buildFillProps(
  fill: string | undefined,
  fillOpacity: number | undefined
): PptxGenJS.ShapeFillProps | undefined {
  if (!fill || fill === 'none') return undefined;
  return {
    type: 'solid',
    color: toHex6(fill),
    transparency: toTransparency(fillOpacity),
  };
}

function emitVectorElementToSlide(
  slide: PptxGenJS.Slide,
  pptx: PptxGenJS,
  el: VectorElement
): void {
  switch (el.kind) {
    case 'rect': {
      const w = Math.max(1, el.w);
      const h = Math.max(1, el.h);
      const hasRadius = typeof el.rx === 'number' && el.rx > 0.2;
      const shapeType = hasRadius ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;
      const rectRadiusIn = hasRadius
        ? Math.min(toInch(el.rx!), Math.min(toInch(w), toInch(h)) * 0.49)
        : undefined;

      slide.addShape(shapeType, {
        x: toInch(el.x),
        y: toInch(el.y),
        w: toInch(w),
        h: toInch(h),
        rectRadius: rectRadiusIn,
        fill: buildFillProps(el.fill, el.fillOpacity),
        line: buildLineProps(el.stroke, el.strokeWidth, el.dashArray),
        rotate: el.rotate,
        objectName: el.objectName,
      });
      return;
    }

    case 'ellipse': {
      const rx = Math.max(0.5, el.rx);
      const ry = Math.max(0.5, el.ry);
      slide.addShape(pptx.ShapeType.ellipse, {
        x: toInch(el.cx - rx),
        y: toInch(el.cy - ry),
        w: toInch(rx * 2),
        h: toInch(ry * 2),
        fill: buildFillProps(el.fill, el.fillOpacity),
        line: buildLineProps(el.stroke, el.strokeWidth, el.dashArray),
        rotate: el.rotate,
        objectName: el.objectName,
      });
      return;
    }

    case 'line': {
      const dx = el.x2 - el.x1;
      const dy = el.y2 - el.y1;
      if (Math.hypot(dx, dy) < 0.2) return;
      const minX = Math.min(el.x1, el.x2);
      const minY = Math.min(el.y1, el.y2);
      const w = Math.abs(dx);
      const h = Math.abs(dy);

      slide.addShape(pptx.ShapeType.line, {
        x: toInch(minX),
        y: toInch(minY),
        w: toInch(w),
        h: toInch(h),
        flipH: el.x2 < el.x1,
        flipV: el.y2 < el.y1,
        line: buildLineProps(
          el.stroke,
          el.strokeWidth,
          el.dashArray,
          el.arrowStart,
          el.arrowEnd
        ),
        objectName: el.objectName,
      });
      return;
    }

    case 'polygon': {
      if (el.points.length < 2) return;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of el.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      const spanW = Math.max(1.5, maxX - minX);
      const spanH = Math.max(1.5, maxY - minY);
      const points: PptxGenJS.ShapeProps['points'] = el.points.map((p, idx) => ({
        x: toInch(p.x - minX),
        y: toInch(p.y - minY),
        moveTo: idx === 0 ? true : undefined,
      }));
      if (el.closed !== false) {
        points.push({ close: true });
      }

      slide.addShape('custGeom' as PptxGenJS.SHAPE_NAME, {
        x: toInch(minX),
        y: toInch(minY),
        w: toInch(spanW),
        h: toInch(spanH),
        points,
        fill: el.closed === false ? undefined : buildFillProps(el.fill, el.fillOpacity),
        line: buildLineProps(
          el.stroke,
          el.strokeWidth,
          el.dashArray,
          el.arrowStart,
          el.arrowEnd
        ),
        objectName: el.objectName,
      });
      return;
    }

    case 'path': {
      if (el.commands.length < 2) return;
      const { minX, minY, maxX, maxY } = computePathBounds(el.commands);
      const spanW = Math.max(1.5, maxX - minX);
      const spanH = Math.max(1.5, maxY - minY);

      const points: NonNullable<PptxGenJS.ShapeProps['points']> = [];
      let isClosed = false;

      for (const cmd of el.commands) {
        switch (cmd.type) {
          case 'M':
            points.push({ x: toInch(cmd.x - minX), y: toInch(cmd.y - minY), moveTo: true });
            break;
          case 'L':
            points.push({ x: toInch(cmd.x - minX), y: toInch(cmd.y - minY) });
            break;
          case 'Q':
            points.push({
              x: toInch(cmd.x - minX),
              y: toInch(cmd.y - minY),
              curve: {
                type: 'quadratic',
                x1: toInch(cmd.cx - minX),
                y1: toInch(cmd.cy - minY),
              },
            });
            break;
          case 'C':
            points.push({
              x: toInch(cmd.x - minX),
              y: toInch(cmd.y - minY),
              curve: {
                type: 'cubic',
                x1: toInch(cmd.x1 - minX),
                y1: toInch(cmd.y1 - minY),
                x2: toInch(cmd.x2 - minX),
                y2: toInch(cmd.y2 - minY),
              },
            });
            break;
          case 'Z':
            isClosed = true;
            points.push({ close: true });
            break;
        }
      }

      if (points.length < 2) return;

      slide.addShape('custGeom' as PptxGenJS.SHAPE_NAME, {
        x: toInch(minX),
        y: toInch(minY),
        w: toInch(spanW),
        h: toInch(spanH),
        points,
        fill: isClosed || el.fill ? buildFillProps(el.fill, el.fillOpacity) : undefined,
        line: buildLineProps(el.stroke, el.strokeWidth, el.dashArray),
        objectName: el.objectName,
      });
      return;
    }

    case 'text': {
      const w = Math.max(12, el.w);
      const h = Math.max(10, el.h);
      if (el.bgFill || el.bgStroke) {
        const hasRadius = typeof el.bgRx === 'number' && el.bgRx > 0.2;
        slide.addShape(hasRadius ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, {
          x: toInch(el.x),
          y: toInch(el.y),
          w: toInch(w),
          h: toInch(h),
          rectRadius: hasRadius
            ? Math.min(toInch(el.bgRx!), Math.min(toInch(w), toInch(h)) * 0.49)
            : undefined,
          fill: buildFillProps(el.bgFill, el.bgOpacity),
          line: buildLineProps(el.bgStroke, el.bgStrokeWidth),
          objectName: `${el.objectName?.replace(/[\r\n]+/g, ' ') ?? 'Text'} Card`,
        });
      }

      slide.addText(el.text, {
        x: toInch(el.x),
        y: toInch(el.y),
        w: toInch(w),
        h: toInch(h),
        fontSize: Math.max(6.5, el.fontSize),
        fontFace: el.fontFamily || 'Microsoft YaHei',
        bold: el.fontWeight === 'bold' || el.fontWeight === 'semibold',
        italic: el.fontStyle === 'italic',
        color: toHex6(el.color),
        align: el.align ?? 'center',
        valign: el.valign ?? 'middle',
        margin: [1, 3, 1, 3],
        wrap: true,
        isTextBox: true,
        rotate: el.rotate,
        objectName: el.objectName?.replace(/[\r\n]+/g, ' '),
      });
      return;
    }
  }
}

export async function buildPptxPresentation(
  doc: CanvasDocument,
  lang: 'zh' | 'en'
): Promise<PptxGenJS> {
  const mod = await import('pptxgenjs');
  const PptxCtor = mod.default;
  const pptx = new PptxCtor();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333" x 7.5" matching 960pt x 540pt at 72pt/in
  pptx.author = 'SciFigureStudio';
  pptx.company = 'Open STEM Figures (CC0)';
  pptx.subject = 'Parametric Editable Scientific Figure';
  pptx.title = doc.title || 'SciFigureStudio Diagram';

  const { palette, elements } = compileDocumentToElements(doc, lang);
  const slide = pptx.addSlide();
  slide.background = { color: toHex6(palette.canvasBg, 'FFFFFF') };

  for (const el of elements) {
    emitVectorElementToSlide(slide, pptx, el);
  }

  return pptx;
}

export async function exportDocumentToPptxUint8Array(
  doc: CanvasDocument,
  lang: 'zh' | 'en'
): Promise<Uint8Array> {
  const pptx = await buildPptxPresentation(doc, lang);
  const data = await pptx.write({ outputType: 'uint8array', compression: true });
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  throw new Error('Unexpected pptxgenjs output buffer type');
}

export async function exportDocumentToPptxBlob(
  doc: CanvasDocument,
  lang: 'zh' | 'en'
): Promise<Blob> {
  const bytes = await exportDocumentToPptxUint8Array(doc, lang);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}
