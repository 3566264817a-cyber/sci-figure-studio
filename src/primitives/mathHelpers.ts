import { ArrowStyle, PathCommand, PrimitiveBuildContext, VectorElement } from '../types/scene';

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function round2(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.round(v * 100) / 100;
}

export function numParam(
  params: Record<string, number | string>,
  key: string,
  fallback: number,
  min?: number,
  max?: number
): number {
  const raw = params[key];
  const n = typeof raw === 'number' ? raw : Number(raw);
  const safe = Number.isFinite(n) ? n : fallback;
  if (min !== undefined && max !== undefined) return clamp(safe, min, max);
  if (min !== undefined) return Math.max(min, safe);
  if (max !== undefined) return Math.min(max, safe);
  return safe;
}

export function strParam(
  params: Record<string, number | string>,
  key: string,
  fallback: string
): string {
  const raw = params[key];
  return typeof raw === 'string' && raw.length > 0 ? raw : fallback;
}

export function arrowParam(params: Record<string, number | string>, fallback: ArrowStyle = 'triangle'): ArrowStyle {
  const v = strParam(params, 'arrowStyle', fallback);
  if (v === 'triangle' || v === 'stealth' || v === 'open' || v === 'none') return v;
  return fallback;
}

/** Deterministic pseudo-random generator for reproducible chain walks */
export function seededRand(seed: number): () => number {
  let s = (Math.floor(seed * 9973) + 1234567) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Approximate an elliptical arc from startRad to endRad using smooth cubic Beziers */
export function arcCommands(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startRad: number,
  endRad: number,
  moveFirst = true
): PathCommand[] {
  const total = endRad - startRad;
  const segs = Math.max(1, Math.ceil(Math.abs(total) / (Math.PI / 2)));
  const dt = total / segs;
  const cmds: PathCommand[] = [];

  for (let i = 0; i < segs; i++) {
    const a0 = startRad + i * dt;
    const a1 = a0 + dt;
    const k = (4 / 3) * Math.tan(dt / 4);
    const cos0 = Math.cos(a0);
    const sin0 = Math.sin(a0);
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);

    const x0 = round2(cx + rx * cos0);
    const y0 = round2(cy + ry * sin0);
    if (i === 0 && moveFirst) {
      cmds.push({ type: 'M', x: x0, y: y0 });
    }
    const x1 = round2(cx + rx * (cos0 - k * sin0));
    const y1 = round2(cy + ry * (sin0 + k * cos0));
    const x2 = round2(cx + rx * (cos1 + k * sin1));
    const y2 = round2(cy + ry * (sin1 - k * cos1));
    const x3 = round2(cx + rx * cos1);
    const y3 = round2(cy + ry * sin1);
    cmds.push({ type: 'C', x1, y1, x2, y2, x: x3, y: y3 });
  }
  return cmds;
}

/** Smooth Catmull-Rom spline converted to cubic Bezier commands */
export function smoothSplineCommands(pts: Array<{ x: number; y: number }>, tension = 0.45): PathCommand[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return [{ type: 'M', x: round2(pts[0].x), y: round2(pts[0].y) }];
  if (pts.length === 2) {
    return [
      { type: 'M', x: round2(pts[0].x), y: round2(pts[0].y) },
      { type: 'L', x: round2(pts[1].x), y: round2(pts[1].y) },
    ];
  }
  const cmds: PathCommand[] = [{ type: 'M', x: round2(pts[0].x), y: round2(pts[0].y) }];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = round2(p1.x + ((p2.x - p0.x) * tension) / 3);
    const c1y = round2(p1.y + ((p2.y - p0.y) * tension) / 3);
    const c2x = round2(p2.x - ((p3.x - p1.x) * tension) / 3);
    const c2y = round2(p2.y - ((p3.y - p1.y) * tension) / 3);
    cmds.push({ type: 'C', x1: c1x, y1: c1y, x2: c2x, y2: c2y, x: round2(p2.x), y: round2(p2.y) });
  }
  return cmds;
}

/** Generate regular polygon vertices centered at (cx, cy) */
export function regularPolygonPoints(
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotationRad = 0
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < sides; i++) {
    const angle = rotationRad + (i * Math.PI * 2) / sides;
    pts.push({
      x: round2(cx + radius * Math.cos(angle)),
      y: round2(cy + radius * Math.sin(angle)),
    });
  }
  return pts;
}

/** Compute an engineering 45-degree ground hatch set along a segment */
export function hatchLines(
  x: number,
  y: number,
  w: number,
  count: number,
  depth: number,
  stroke: string,
  strokeWidth: number,
  upward = false
): VectorElement[] {
  const elems: VectorElement[] = [];
  const step = w / Math.max(2, count);
  for (let i = 0; i <= count; i++) {
    const hx = round2(x + i * step);
    const dx = round2(depth * 0.85);
    const dy = round2(upward ? -depth : depth);
    elems.push({
      kind: 'line',
      x1: hx,
      y1: round2(y),
      x2: round2(hx - dx),
      y2: round2(y + dy),
      stroke,
      strokeWidth: round2(Math.max(0.7, strokeWidth * 0.7)),
    });
  }
  return elems;
}

/** Shared primitive inner workspace box & optional header badge */
export function primitiveFrame(
  ctx: PrimitiveBuildContext,
  defaultTitleZh: string,
  defaultTitleEn: string
): {
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  headerElements: VectorElement[];
} {
  const { x, y, w, h, palette, lang, customTitle } = ctx;
  const title = customTitle?.trim() || (lang === 'zh' ? defaultTitleZh : defaultTitleEn);
  const headerH = clamp(h * 0.14, 16, 24);
  const padX = clamp(w * 0.04, 6, 12);
  const padB = clamp(h * 0.04, 6, 10);

  const headerElements: VectorElement[] = [
    {
      kind: 'text',
      x: round2(x + padX),
      y: round2(y + 4),
      w: round2(w - padX * 2),
      h: round2(headerH),
      text: title,
      fontSize: clamp(Math.round(headerH * 0.55), 8.5, 11.5),
      fontWeight: 'semibold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
      objectName: `Title: ${title}`,
    },
  ];

  return {
    innerX: x + padX,
    innerY: y + headerH + 6,
    innerW: Math.max(40, w - padX * 2),
    innerH: Math.max(40, h - headerH - 6 - padB),
    headerElements,
  };
}

/** 3D isometric-like oblique projection helper */
export function project3D(
  px: number,
  py: number,
  pz: number,
  yawRad: number,
  pitchRad: number
): { x: number; y: number; depth: number } {
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);

  const x1 = px * cosY - pz * sinY;
  const z1 = px * sinY + pz * cosY;
  const y2 = py * cosP - z1 * sinP;
  const z2 = py * sinP + z1 * cosP;

  return { x: x1, y: y2, depth: z2 };
}

export function commandsToSvgD(commands: PathCommand[]): string {
  return commands
    .map((cmd) => {
      switch (cmd.type) {
        case 'M':
          return `M ${cmd.x} ${cmd.y}`;
        case 'L':
          return `L ${cmd.x} ${cmd.y}`;
        case 'Q':
          return `Q ${cmd.cx} ${cmd.cy} ${cmd.x} ${cmd.y}`;
        case 'C':
          return `C ${cmd.x1} ${cmd.y1} ${cmd.x2} ${cmd.y2} ${cmd.x} ${cmd.y}`;
        case 'Z':
          return 'Z';
      }
    })
    .join(' ');
}
