import { commandsToSvgD, round2 } from '../primitives/mathHelpers';
import { ArrowStyle, CanvasDocument, VectorElement } from '../types/scene';
import { compileDocumentToElements } from './sceneCompiler';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function markerId(style: ArrowStyle, color: string, end: 'start' | 'end'): string {
  const cleanCol = color.replace('#', '').toLowerCase();
  return `arrow-${style}-${end}-${cleanCol}`;
}

export function collectArrowMarkers(elements: VectorElement[]): Array<{ id: string; style: ArrowStyle; color: string; end: 'start' | 'end' }> {
  const seen = new Map<string, { id: string; style: ArrowStyle; color: string; end: 'start' | 'end' }>();
  const register = (style: ArrowStyle | undefined, color: string, end: 'start' | 'end') => {
    if (!style || style === 'none') return;
    const id = markerId(style, color, end);
    if (!seen.has(id)) {
      seen.set(id, { id, style, color, end });
    }
  };
  for (const el of elements) {
    if (el.kind === 'line') {
      register(el.arrowStart, el.stroke, 'start');
      register(el.arrowEnd, el.stroke, 'end');
    } else if (el.kind === 'polygon' && el.stroke) {
      register(el.arrowStart, el.stroke, 'start');
      register(el.arrowEnd, el.stroke, 'end');
    }
  }
  return Array.from(seen.values());
}

export function renderElementToSvgString(el: VectorElement): string {
  switch (el.kind) {
    case 'rect': {
      const rotAttr = el.rotate
        ? ` transform="rotate(${round2(el.rotate)} ${round2(el.x + el.w / 2)} ${round2(el.y + el.h / 2)})"`
        : '';
      return `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}"${
        el.rx ? ` rx="${el.rx}"` : ''
      } fill="${el.fill ?? 'none'}"${
        el.fillOpacity !== undefined ? ` fill-opacity="${el.fillOpacity}"` : ''
      } stroke="${el.stroke ?? 'none'}" stroke-width="${el.strokeWidth ?? 0}"${
        el.dashArray ? ` stroke-dasharray="${el.dashArray}"` : ''
      }${rotAttr}/>`;
    }
    case 'ellipse': {
      const rotAttr = el.rotate ? ` transform="rotate(${round2(el.rotate)} ${el.cx} ${el.cy})"` : '';
      return `<ellipse cx="${el.cx}" cy="${el.cy}" rx="${el.rx}" ry="${el.ry}" fill="${el.fill ?? 'none'}"${
        el.fillOpacity !== undefined ? ` fill-opacity="${el.fillOpacity}"` : ''
      } stroke="${el.stroke ?? 'none'}" stroke-width="${el.strokeWidth ?? 0}"${
        el.dashArray ? ` stroke-dasharray="${el.dashArray}"` : ''
      }${rotAttr}/>`;
    }
    case 'line': {
      const mStart =
        el.arrowStart && el.arrowStart !== 'none'
          ? ` marker-start="url(#${markerId(el.arrowStart, el.stroke, 'start')})"`
          : '';
      const mEnd =
        el.arrowEnd && el.arrowEnd !== 'none'
          ? ` marker-end="url(#${markerId(el.arrowEnd, el.stroke, 'end')})"`
          : '';
      return `<line x1="${el.x1}" y1="${el.y1}" x2="${el.x2}" y2="${el.y2}" stroke="${el.stroke}" stroke-width="${el.strokeWidth}" stroke-linecap="round"${
        el.dashArray ? ` stroke-dasharray="${el.dashArray}"` : ''
      }${mStart}${mEnd}/>`;
    }
    case 'polygon': {
      const ptsStr = el.points.map((p) => `${p.x},${p.y}`).join(' ');
      if (el.closed === false) {
        const strokeCol = el.stroke ?? '#000000';
        const mStart =
          el.arrowStart && el.arrowStart !== 'none'
            ? ` marker-start="url(#${markerId(el.arrowStart, strokeCol, 'start')})"`
            : '';
        const mEnd =
          el.arrowEnd && el.arrowEnd !== 'none'
            ? ` marker-end="url(#${markerId(el.arrowEnd, strokeCol, 'end')})"`
            : '';
        return `<polyline points="${ptsStr}" fill="none" stroke="${strokeCol}" stroke-width="${
          el.strokeWidth ?? 1
        }" stroke-linejoin="round" stroke-linecap="round"${
          el.dashArray ? ` stroke-dasharray="${el.dashArray}"` : ''
        }${mStart}${mEnd}/>`;
      }
      return `<polygon points="${ptsStr}" fill="${el.fill ?? 'none'}"${
        el.fillOpacity !== undefined ? ` fill-opacity="${el.fillOpacity}"` : ''
      } stroke="${el.stroke ?? 'none'}" stroke-width="${el.strokeWidth ?? 0}" stroke-linejoin="round"${
        el.dashArray ? ` stroke-dasharray="${el.dashArray}"` : ''
      }/>`;
    }
    case 'path': {
      const d = commandsToSvgD(el.commands);
      return `<path d="${d}" fill="${el.fill ?? 'none'}"${
        el.fillOpacity !== undefined ? ` fill-opacity="${el.fillOpacity}"` : ''
      } stroke="${el.stroke ?? 'none'}" stroke-width="${el.strokeWidth ?? 0}" stroke-linecap="round" stroke-linejoin="round"${
        el.dashArray ? ` stroke-dasharray="${el.dashArray}"` : ''
      }/>`;
    }
    case 'text': {
      const parts: string[] = [];
      if (el.bgFill || el.bgStroke) {
        parts.push(
          `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" rx="${el.bgRx ?? 0}" fill="${
            el.bgFill ?? 'none'
          }"${el.bgOpacity !== undefined ? ` fill-opacity="${el.bgOpacity}"` : ''} stroke="${
            el.bgStroke ?? 'none'
          }" stroke-width="${el.bgStrokeWidth ?? 0}"/>`
        );
      }
      const lines = el.text.split('\n');
      const anchor = el.align === 'right' ? 'end' : el.align === 'left' ? 'start' : 'middle';
      const tx =
        el.align === 'right'
          ? round2(el.x + el.w - 4)
          : el.align === 'left'
          ? round2(el.x + 4)
          : round2(el.x + el.w / 2);
      const lineHeight = el.fontSize * 1.22;
      const blockH = lines.length * lineHeight;
      const startY =
        el.valign === 'top'
          ? el.y + el.fontSize
          : el.valign === 'bottom'
          ? el.y + el.h - blockH + el.fontSize * 0.85
          : el.y + (el.h - blockH) / 2 + el.fontSize * 0.88;
      const weight = el.fontWeight === 'bold' ? '700' : el.fontWeight === 'semibold' ? '600' : '400';
      const family = el.fontFamily || 'Inter, "Microsoft YaHei", "PingFang SC", Arial, sans-serif';
      const tspans = lines
        .map(
          (line, idx) =>
            `<tspan x="${tx}" y="${round2(startY + idx * lineHeight)}">${escapeXml(line)}</tspan>`
        )
        .join('');
      parts.push(
        `<text font-family="${escapeXml(family)}" font-size="${el.fontSize}" font-weight="${weight}" font-style="${
          el.fontStyle ?? 'normal'
        }" fill="${el.color}" text-anchor="${anchor}">${tspans}</text>`
      );
      return parts.join('');
    }
  }
}

export function renderDocumentToSvgString(doc: CanvasDocument, lang: 'zh' | 'en'): string {
  const { palette, elements } = compileDocumentToElements(doc, lang);
  const markers = collectArrowMarkers(elements);

  const defsXml = markers
    .map((m) => {
      const orient = m.end === 'start' ? 'auto-start-reverse' : 'auto';
      if (m.style === 'open') {
        return `<marker id="${m.id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="${orient}"><path d="M 1.5 1.5 L 8.5 5 L 1.5 8.5" fill="none" stroke="${m.color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>`;
      }
      if (m.style === 'stealth') {
        return `<marker id="${m.id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="${orient}"><path d="M 1 1.5 L 9.2 5 L 1 8.5 L 3 5 Z" fill="${m.color}"/></marker>`;
      }
      return `<marker id="${m.id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="${orient}"><path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill="${m.color}"/></marker>`;
    })
    .join('');

  const bodyXml = elements.map(renderElementToSvgString).join('\n  ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}">
  <defs>${defsXml}</defs>
  <rect x="0" y="0" width="${doc.width}" height="${doc.height}" fill="${palette.canvasBg}"/>
  ${bodyXml}
</svg>`;
}

/** Export high-resolution 600 DPI journal-grade PNG (4000 × 2250 px for 6.67 in × 3.75 in double-column figure) */
export async function exportDocumentToPngBlob(
  doc: CanvasDocument,
  lang: 'zh' | 'en',
  targetWidthPx = 4000
): Promise<Blob> {
  const svgString = renderDocumentToSvgString(doc, lang);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG to PNG'));
      image.src = url;
    });

    const targetHeightPx = Math.round((targetWidthPx * doc.height) / doc.width);
    const canvas = document.createElement('canvas');
    canvas.width = targetWidthPx;
    canvas.height = targetHeightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, targetWidthPx, targetHeightPx);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas toBlob returned null'));
      }, 'image/png');
    });
    return pngBlob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
