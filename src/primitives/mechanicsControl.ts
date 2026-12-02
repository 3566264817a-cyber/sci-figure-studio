import { PrimitiveBuildContext, PrimitiveSpec, VectorElement } from '../types/scene';
import {
  arcCommands,
  arrowParam,
  clamp,
  hatchLines,
  numParam,
  primitiveFrame,
  round2,
  smoothSplineCommands,
} from './mathHelpers';

export const ballBearing: PrimitiveSpec = {
  id: 'ball-bearing',
  track: 'mechanics',
  nameZh: '深沟球轴承剖面结构图',
  nameEn: 'Deep-Groove Ball Bearing Section',
  summaryZh: '精确计算内外圈滚道、节圆滚动体分布、保持架圆弧与径向载荷/故障点蚀标注。',
  summaryEn: 'Deep-groove ball bearing cross-section with pitch circle balls, cage retainer, raceway defect marker, and Fr vector.',
  formulaNote: 'BPFO = (Nb/2)·fr·(1 − d/D·cosα)',
  defaultSize: { w: 215, h: 195 },
  defaultParams: {
    ballCount: 8,
    pitchRatio: 64,
    defectToggle: 1,
    strokeWidth: 1.4,
    fontSize: 8.5,
  },
  paramDefs: [
    { key: 'ballCount', labelZh: '钢球数量 Nb', labelEn: 'Ball Count Nb', type: 'slider', min: 6, max: 14, step: 1 },
    { key: 'pitchRatio', labelZh: '节圆直径比', labelEn: 'Pitch Diameter %', type: 'slider', min: 52, max: 74, step: 2, unit: '%' },
    { key: 'defectToggle', labelZh: '外圈剥落标记', labelEn: 'Spall Marker', type: 'slider', min: 0, max: 1, step: 1 },
    { key: 'strokeWidth', labelZh: '线条粗细', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11.5, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const nBalls = Math.round(numParam(params, 'ballCount', 8, 6, 14));
    const pitchRatio = numParam(params, 'pitchRatio', 64, 52, 74) / 100;
    const showSpall = numParam(params, 'defectToggle', 1, 0, 1) >= 0.5;
    const sw = numParam(params, 'strokeWidth', 1.4, 0.7, 2.6);
    const fs = numParam(params, 'fontSize', 8.5, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '深沟球轴承几何剖面',
      'Deep-Groove Ball Bearing'
    );
    const elems: VectorElement[] = [...headerElements];

    const maxR = clamp(Math.min(innerW, innerH - 18) * 0.44, 34, 72);
    const cx = innerX + innerW * 0.5;
    const cy = innerY + (innerH - 14) * 0.5;

    const rOuter = maxR;
    const rPitch = maxR * pitchRatio;
    const ballR = clamp((rOuter - rOuter * 0.34) * 0.24, 5, (2 * Math.PI * rPitch) / (nBalls * 2.55));
    const rOuterRace = rPitch + ballR;
    const rInnerRace = rPitch - ballR;
    const rBore = clamp(rInnerRace * 0.58, 12, rInnerRace - 5);

    // Outer ring
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rOuter),
      ry: round2(rOuter),
      fill: palette.surfaceAlt,
      fillOpacity: 0.7,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Outer Ring',
    });
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rOuterRace),
      ry: round2(rOuterRace),
      fill: palette.canvasBg,
      stroke: palette.ink,
      strokeWidth: round2(sw * 0.9),
    });

    // Pitch circle (dashed)
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rPitch),
      ry: round2(rPitch),
      stroke: accentColor,
      strokeWidth: 0.9,
      dashArray: '3 2',
      objectName: 'Cage Pitch Circle',
    });

    // Inner ring & bore
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rInnerRace),
      ry: round2(rInnerRace),
      fill: palette.surfaceAlt,
      fillOpacity: 0.75,
      stroke: palette.ink,
      strokeWidth: round2(sw * 0.9),
      objectName: 'Inner Ring',
    });
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rBore),
      ry: round2(rBore),
      fill: palette.canvasBg,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Shaft Bore',
    });

    // Rolling balls
    for (let i = 0; i < nBalls; i++) {
      const ang = (i * Math.PI * 2) / nBalls - Math.PI / 2;
      const bx = round2(cx + rPitch * Math.cos(ang));
      const by = round2(cy + rPitch * Math.sin(ang));
      elems.push({
        kind: 'ellipse',
        cx: bx,
        cy: by,
        rx: round2(ballR),
        ry: round2(ballR),
        fill: accentColor,
        stroke: palette.ink,
        strokeWidth: 0.9,
        objectName: `Rolling Ball ${i + 1}`,
      });
      elems.push({
        kind: 'ellipse',
        cx: round2(bx - ballR * 0.28),
        cy: round2(by - ballR * 0.28),
        rx: round2(Math.max(1.2, ballR * 0.24)),
        ry: round2(Math.max(1.2, ballR * 0.24)),
        fill: '#FFFFFF',
        fillOpacity: 0.75,
      });
    }

    // Optional outer raceway spall notch at bottom
    if (showSpall) {
      const spallY = cy + rOuterRace;
      elems.push({
        kind: 'polygon',
        points: [
          { x: round2(cx - 5), y: round2(spallY - 1) },
          { x: round2(cx), y: round2(spallY + 5) },
          { x: round2(cx + 5), y: round2(spallY - 1) },
        ],
        closed: true,
        fill: palette.secondary,
        stroke: palette.secondary,
        strokeWidth: 0.8,
        objectName: 'Outer Race Spall',
      });
    }

    // Radial load Fr arrow at top
    elems.push({
      kind: 'line',
      x1: round2(cx),
      y1: round2(cy - rOuter - 12),
      x2: round2(cx),
      y2: round2(cy - rOuter + 1),
      stroke: palette.secondary,
      strokeWidth: 1.5,
      arrowEnd: 'triangle',
    });
    elems.push({
      kind: 'text',
      x: round2(cx + 4),
      y: round2(cy - rOuter - 14),
      w: 24,
      h: 12,
      text: 'Fr',
      fontSize: fs,
      fontWeight: 'bold',
      fontStyle: 'italic',
      color: palette.secondary,
      align: 'left',
      valign: 'middle',
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text:
        lang === 'zh'
          ? `Nb=${nBalls} 球 · 节圆比 ${Math.round(pitchRatio * 100)}%${showSpall ? ' · 含外圈点蚀' : ''}`
          : `Nb=${nBalls} Balls · Dp ${Math.round(pitchRatio * 100)}%${showSpall ? ' · Outer Spall' : ''}`,
      fontSize: clamp(fs * 0.9, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

function gearPolygon(
  cx: number,
  cy: number,
  pitchR: number,
  teeth: number,
  phaseRad: number,
  internal = false
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const addendum = clamp((2 * Math.PI * pitchR) / (teeth * 4.2), 1.8, 4.5);
  const rRoot = internal ? pitchR + addendum : pitchR - addendum;
  const rTip = internal ? pitchR - addendum : pitchR + addendum;

  for (let i = 0; i < teeth; i++) {
    const base = phaseRad + (i * Math.PI * 2) / teeth;
    const step = (Math.PI * 2) / teeth;
    const a1 = base + step * 0.12;
    const a2 = base + step * 0.28;
    const a3 = base + step * 0.52;
    const a4 = base + step * 0.68;

    pts.push({ x: round2(cx + rRoot * Math.cos(a1)), y: round2(cy + rRoot * Math.sin(a1)) });
    pts.push({ x: round2(cx + rTip * Math.cos(a2)), y: round2(cy + rTip * Math.sin(a2)) });
    pts.push({ x: round2(cx + rTip * Math.cos(a3)), y: round2(cy + rTip * Math.sin(a3)) });
    pts.push({ x: round2(cx + rRoot * Math.cos(a4)), y: round2(cy + rRoot * Math.sin(a4)) });
  }
  return pts;
}

export const planetaryGear: PrimitiveSpec = {
  id: 'planetary-gear',
  track: 'mechanics',
  nameZh: '行星齿轮传动简图',
  nameEn: 'Planetary Gear Train',
  summaryZh: '满足 Zr = Zs + 2·Zp 几何啮合约束，精确生成太阳轮、行星轮、行星架与内齿圈结构。',
  summaryEn: 'Epicyclic planetary gear train satisfying Zr = Zs + 2·Zp with sun, planets, carrier ring, and ring gear.',
  formulaNote: 'i = 1 + Zr / Zs  (Zr = Zs + 2Zp)',
  defaultSize: { w: 220, h: 195 },
  defaultParams: {
    planetCount: 3,
    sunTeeth: 14,
    carrierAngleDeg: 30,
    strokeWidth: 1.2,
    fontSize: 8.5,
  },
  paramDefs: [
    { key: 'planetCount', labelZh: '行星轮数量 Np', labelEn: 'Planet Count', type: 'slider', min: 2, max: 4, step: 1 },
    { key: 'sunTeeth', labelZh: '太阳轮齿数 Zs', labelEn: 'Sun Teeth Zs', type: 'slider', min: 10, max: 18, step: 2 },
    { key: 'carrierAngleDeg', labelZh: '行星架转角', labelEn: 'Carrier Angle', type: 'slider', min: 0, max: 90, step: 5, unit: '°' },
    { key: 'strokeWidth', labelZh: '齿廓线粗', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.2, step: 0.1, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const np = Math.round(numParam(params, 'planetCount', 3, 2, 4));
    const zs = Math.round(numParam(params, 'sunTeeth', 14, 10, 18));
    const carrierDeg = numParam(params, 'carrierAngleDeg', 30, 0, 90);
    const sw = numParam(params, 'strokeWidth', 1.2, 0.7, 2.4);
    const fs = numParam(params, 'fontSize', 8.5, 7, 11.5);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '行星齿轮传动机构 (2K-H)',
      'Planetary Gear Train (2K-H)'
    );
    const elems: VectorElement[] = [...headerElements];

    const zp = Math.max(8, Math.round(zs * 0.7));
    const zr = zs + 2 * zp;
    const outerR = clamp(Math.min(innerW, innerH - 18) * 0.44, 34, 72);
    const mod = (outerR * 0.86) / (zr / 2);
    const rSun = (zs * mod) / 2;
    const rPlanet = (zp * mod) / 2;
    const rRingPitch = (zr * mod) / 2;
    const rCarrier = rSun + rPlanet;

    const cx = innerX + innerW * 0.5;
    const cy = innerY + (innerH - 14) * 0.5;

    // Outer Ring Gear casing
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(outerR),
      ry: round2(outerR),
      fill: palette.surfaceAlt,
      fillOpacity: 0.65,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Ring Gear Housing',
    });
    elems.push({
      kind: 'polygon',
      points: gearPolygon(cx, cy, rRingPitch, zr, 0, true),
      closed: true,
      fill: palette.canvasBg,
      stroke: palette.ink,
      strokeWidth: round2(sw * 0.85),
      objectName: 'Internal Ring Teeth',
    });

    // Carrier dashed circle
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rCarrier),
      ry: round2(rCarrier),
      stroke: palette.mutedInk,
      strokeWidth: 0.9,
      dashArray: '3 2',
      objectName: 'Planet Carrier',
    });

    // Sun gear
    elems.push({
      kind: 'polygon',
      points: gearPolygon(cx, cy, rSun, zs, 0, false),
      closed: true,
      fill: accentColor,
      fillOpacity: 0.35,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Sun Gear',
    });
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(Math.max(3.5, rSun * 0.35)),
      ry: round2(Math.max(3.5, rSun * 0.35)),
      fill: palette.canvasBg,
      stroke: accentColor,
      strokeWidth: 1,
    });

    // Planet gears
    const carrierRad = (carrierDeg * Math.PI) / 180;
    for (let i = 0; i < np; i++) {
      const ang = carrierRad + (i * Math.PI * 2) / np;
      const px = cx + rCarrier * Math.cos(ang);
      const py = cy + rCarrier * Math.sin(ang);
      elems.push({
        kind: 'line',
        x1: round2(cx),
        y1: round2(cy),
        x2: round2(px),
        y2: round2(py),
        stroke: palette.mutedInk,
        strokeWidth: 0.9,
        dashArray: '2 2',
      });
      elems.push({
        kind: 'polygon',
        points: gearPolygon(px, py, rPlanet, zp, ang + Math.PI / zp, false),
        closed: true,
        fill: palette.secondary,
        fillOpacity: 0.3,
        stroke: palette.secondary,
        strokeWidth: sw,
        objectName: `Planet Gear ${i + 1}`,
      });
      elems.push({
        kind: 'ellipse',
        cx: round2(px),
        cy: round2(py),
        rx: round2(Math.max(2.5, rPlanet * 0.28)),
        ry: round2(Math.max(2.5, rPlanet * 0.28)),
        fill: palette.canvasBg,
        stroke: palette.secondary,
        strokeWidth: 0.9,
      });
    }

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? `Zs=${zs} · Zp=${zp} · Zr=${zr}` : `Sun=${zs} · Planet=${zp} · Ring=${zr}`,
      fontSize: clamp(fs * 0.9, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const springDamper: PrimitiveSpec = {
  id: 'spring-damper',
  track: 'mechanics',
  nameZh: '弹簧-阻尼振动力学模型',
  nameEn: 'Mass-Spring-Damper Dynamics',
  summaryZh: '经典单自由度 SDOF 动力学模型：固定端 45° 剖面斜线、螺旋弹簧 k、粘性阻尼器 c 与质量块 m。',
  summaryEn: 'Single-degree-of-freedom m-c-k dynamic model with hatched fixed wall, helical spring k, dashpot c, and mass m.',
  formulaNote: 'mẍ + cẋ + kx = F(t)',
  defaultSize: { w: 220, h: 195 },
  defaultParams: {
    springCoils: 6,
    compressionPct: 35,
    massScale: 100,
    strokeWidth: 1.4,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'springCoils', labelZh: '弹簧有效匝数', labelEn: 'Spring Coils', type: 'slider', min: 4, max: 9, step: 1 },
    { key: 'compressionPct', labelZh: '弹簧压缩量', labelEn: 'Compression', type: 'slider', min: 10, max: 65, step: 5, unit: '%' },
    { key: 'massScale', labelZh: '质量块尺寸', labelEn: 'Mass Size', type: 'slider', min: 75, max: 120, step: 5, unit: '%' },
    { key: 'strokeWidth', labelZh: '线条粗细', labelEn: 'Stroke Width', type: 'slider', min: 0.9, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '符号字号', labelEn: 'Font Size', type: 'slider', min: 7.5, max: 12, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const coils = Math.round(numParam(params, 'springCoils', 6, 4, 9));
    const comp = numParam(params, 'compressionPct', 35, 10, 65) / 100;
    const mScale = numParam(params, 'massScale', 100, 75, 120) / 100;
    const sw = numParam(params, 'strokeWidth', 1.4, 0.8, 2.6);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '弹簧-阻尼单自由度模型',
      'Mass-Spring-Damper (m-c-k)'
    );
    const elems: VectorElement[] = [...headerElements];

    const wallX = innerX + 18;
    const wallW = innerW - 36;
    const wallY = innerY + 12;

    // Ground/ceiling line + 45 deg hatching
    elems.push({
      kind: 'line',
      x1: round2(wallX),
      y1: round2(wallY),
      x2: round2(wallX + wallW),
      y2: round2(wallY),
      stroke: palette.ink,
      strokeWidth: round2(sw * 1.15),
    });
    elems.push(...hatchLines(wallX + 6, wallY, wallW - 12, 12, 7, palette.mutedInk, sw, true));

    // Mass block position
    const massW = clamp(wallW * 0.68 * mScale, 60, wallW - 10);
    const massH = clamp(innerH * 0.24 * mScale, 24, 38);
    const massX = innerX + (innerW - massW) / 2;
    const maxSpan = innerH - massH - 44;
    const legLen = clamp(maxSpan * (0.95 - comp * 0.42), 34, maxSpan);
    const massY = wallY + legLen;

    // Spring on left branch
    const springX = massX + massW * 0.28;
    const sTop = wallY + 8;
    const sBot = massY - 8;
    const springPts: Array<{ x: number; y: number }> = [
      { x: round2(springX), y: round2(wallY) },
      { x: round2(springX), y: round2(sTop) },
    ];
    const ampX = 9;
    const dy = (sBot - sTop) / (coils * 2);
    for (let i = 0; i < coils * 2; i++) {
      const sy = sTop + (i + 0.5) * dy;
      const sx = springX + (i % 2 === 0 ? -ampX : ampX);
      springPts.push({ x: round2(sx), y: round2(sy) });
    }
    springPts.push({ x: round2(springX), y: round2(sBot) });
    springPts.push({ x: round2(springX), y: round2(massY) });

    elems.push({
      kind: 'polygon',
      points: springPts,
      closed: false,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Helical Spring k',
    });
    elems.push({
      kind: 'text',
      x: round2(springX - 28),
      y: round2((wallY + massY) / 2 - 8),
      w: 18,
      h: 16,
      text: 'k',
      fontSize: fs,
      fontWeight: 'bold',
      fontStyle: 'italic',
      color: accentColor,
      align: 'center',
      valign: 'middle',
    });

    // Viscous dashpot damper on right branch
    const dampX = massX + massW * 0.72;
    const cylTop = wallY + legLen * 0.24;
    const cylH = Math.max(16, legLen * 0.46);
    const cylW = 14;
    elems.push({
      kind: 'line',
      x1: round2(dampX),
      y1: round2(wallY),
      x2: round2(dampX),
      y2: round2(cylTop),
      stroke: palette.tertiary,
      strokeWidth: sw,
    });
    // Cylinder U-housing
    elems.push({
      kind: 'polygon',
      closed: false,
      points: [
        { x: round2(dampX - cylW / 2), y: round2(cylTop + cylH) },
        { x: round2(dampX - cylW / 2), y: round2(cylTop) },
        { x: round2(dampX + cylW / 2), y: round2(cylTop) },
        { x: round2(dampX + cylW / 2), y: round2(cylTop + cylH) },
      ],
      stroke: palette.tertiary,
      strokeWidth: sw,
      objectName: 'Dashpot Cylinder c',
    });
    // Piston T-rod from mass
    const pistY = cylTop + cylH * 0.45;
    elems.push({
      kind: 'line',
      x1: round2(dampX),
      y1: round2(massY),
      x2: round2(dampX),
      y2: round2(pistY),
      stroke: palette.tertiary,
      strokeWidth: sw,
    });
    elems.push({
      kind: 'line',
      x1: round2(dampX - cylW * 0.36),
      y1: round2(pistY),
      x2: round2(dampX + cylW * 0.36),
      y2: round2(pistY),
      stroke: palette.tertiary,
      strokeWidth: round2(sw * 1.25),
    });
    elems.push({
      kind: 'text',
      x: round2(dampX + 10),
      y: round2((wallY + massY) / 2 - 8),
      w: 16,
      h: 16,
      text: 'c',
      fontSize: fs,
      fontWeight: 'bold',
      fontStyle: 'italic',
      color: palette.tertiary,
      align: 'center',
      valign: 'middle',
    });

    // Mass m block
    elems.push({
      kind: 'rect',
      x: round2(massX),
      y: round2(massY),
      w: round2(massW),
      h: round2(massH),
      rx: 4,
      fill: accentColor,
      fillOpacity: 0.22,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Mass Block m',
    });
    elems.push({
      kind: 'text',
      x: round2(massX),
      y: round2(massY),
      w: round2(massW),
      h: round2(massH),
      text: lang === 'zh' ? '质量 m' : 'Mass m',
      fontSize: fs,
      fontWeight: 'bold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // External excitation force F(t) arrow
    const fStart = massY + massH;
    const fEnd = Math.min(innerY + innerH - 4, fStart + 18);
    elems.push({
      kind: 'line',
      x1: round2(innerX + innerW * 0.5),
      y1: round2(fStart),
      x2: round2(innerX + innerW * 0.5),
      y2: round2(fEnd),
      stroke: palette.secondary,
      strokeWidth: round2(sw * 1.15),
      arrowEnd: 'triangle',
    });
    elems.push({
      kind: 'text',
      x: round2(innerX + innerW * 0.5 + 6),
      y: round2(fStart + 2),
      w: 44,
      h: 14,
      text: 'F(t), x(t)',
      fontSize: clamp(fs * 0.88, 7, 10.5),
      fontStyle: 'italic',
      fontWeight: 'semibold',
      color: palette.secondary,
      align: 'left',
      valign: 'middle',
    });

    return elems;
  },
};

export const pidControlLoop: PrimitiveSpec = {
  id: 'pid-control-loop',
  track: 'mechanics',
  nameZh: 'PID 闭环控制框图',
  nameEn: 'PID Closed-Loop Control Diagram',
  summaryZh: '含误差综合点 (+/−)、P/I/D 并联增益模块、被控对象 G(s) 与传感器反馈回路 H(s)。',
  summaryEn: 'Closed-loop feedback control block diagram with summing junction, parallel P/I/D channels, Plant G(s), and feedback H(s).',
  formulaNote: 'u(t) = Kp·e + Ki∫e dt + Kd·de/dt',
  defaultSize: { w: 280, h: 175 },
  defaultParams: {
    pGainPct: 65,
    iGainPct: 40,
    dGainPct: 25,
    strokeWidth: 1.3,
    arrowStyle: 'triangle',
  },
  paramDefs: [
    { key: 'pGainPct', labelZh: '比例权重 Kp', labelEn: 'Kp Gain Weight', type: 'slider', min: 10, max: 100, step: 5, unit: '%' },
    { key: 'iGainPct', labelZh: '积分权重 Ki', labelEn: 'Ki Gain Weight', type: 'slider', min: 0, max: 100, step: 5, unit: '%' },
    { key: 'dGainPct', labelZh: '微分权重 Kd', labelEn: 'Kd Gain Weight', type: 'slider', min: 0, max: 100, step: 5, unit: '%' },
    { key: 'strokeWidth', labelZh: '框图线粗', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.4, step: 0.2, unit: 'pt' },
    {
      key: 'arrowStyle',
      labelZh: '信号箭头',
      labelEn: 'Arrow Style',
      type: 'select',
      options: [
        { value: 'triangle', labelZh: '实心三角', labelEn: 'Triangle' },
        { value: 'stealth', labelZh: '燕尾箭头', labelEn: 'Stealth' },
        { value: 'open', labelZh: '开放箭头', labelEn: 'Open' },
      ],
    },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const kp = numParam(params, 'pGainPct', 65, 10, 100);
    const ki = numParam(params, 'iGainPct', 40, 0, 100);
    const kd = numParam(params, 'dGainPct', 25, 0, 100);
    const sw = numParam(params, 'strokeWidth', 1.3, 0.7, 2.5);
    const arrow = arrowParam(params, 'triangle');

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      'PID 闭环反馈控制系统',
      'PID Closed-Loop Control'
    );
    const elems: VectorElement[] = [...headerElements];

    const yMain = innerY + innerH * 0.42;
    const sum1X = innerX + 34;
    const pidX = innerX + innerW * 0.28;
    const pidW = clamp(innerW * 0.22, 42, 68);
    const sum2X = pidX + pidW + 22;
    const plantX = sum2X + 22;
    const plantW = clamp(innerW * 0.22, 42, 68);
    const outX = innerX + innerW - 10;

    // Reference input r(t)
    elems.push({
      kind: 'line',
      x1: round2(innerX + 4),
      y1: round2(yMain),
      x2: round2(sum1X - 9),
      y2: round2(yMain),
      stroke: palette.ink,
      strokeWidth: sw,
      arrowEnd: arrow,
    });
    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(yMain - 14),
      w: 24,
      h: 12,
      text: 'r(t)',
      fontSize: 8.5,
      fontStyle: 'italic',
      fontWeight: 'semibold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Summing junction 1 (+ / -)
    elems.push({
      kind: 'ellipse',
      cx: round2(sum1X),
      cy: round2(yMain),
      rx: 8,
      ry: 8,
      fill: palette.cardBg,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Error Summing Node',
    });
    elems.push({
      kind: 'text',
      x: round2(sum1X - 18),
      y: round2(yMain + 2),
      w: 10,
      h: 10,
      text: '+',
      fontSize: 8.5,
      fontWeight: 'bold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });
    elems.push({
      kind: 'text',
      x: round2(sum1X + 4),
      y: round2(yMain + 9),
      w: 10,
      h: 10,
      text: '−',
      fontSize: 9,
      fontWeight: 'bold',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });

    // Split to P, I, D branches
    const branchX = sum1X + 20;
    elems.push({
      kind: 'line',
      x1: round2(sum1X + 8),
      y1: round2(yMain),
      x2: round2(branchX),
      y2: round2(yMain),
      stroke: palette.ink,
      strokeWidth: sw,
    });

    const channels = [
      { label: `P (${(kp / 50).toFixed(1)})`, dy: -26, col: accentColor, active: true },
      { label: `I (${(ki / 50).toFixed(1)})`, dy: 0, col: palette.tertiary, active: ki > 0 },
      { label: `D (${(kd / 50).toFixed(1)})`, dy: 26, col: palette.secondary, active: kd > 0 },
    ];

    channels.forEach((ch) => {
      const cy = yMain + ch.dy;
      elems.push({
        kind: 'polygon',
        closed: false,
        points: [
          { x: round2(branchX), y: round2(yMain) },
          { x: round2(branchX), y: round2(cy) },
          { x: round2(pidX), y: round2(cy) },
        ],
        stroke: ch.active ? ch.col : palette.mutedInk,
        strokeWidth: sw * 0.9,
        dashArray: ch.active ? undefined : '3 2',
      });
      elems.push({
        kind: 'rect',
        x: round2(pidX),
        y: round2(cy - 10),
        w: round2(pidW),
        h: 20,
        rx: 3,
        fill: ch.active ? ch.col : palette.surfaceAlt,
        fillOpacity: ch.active ? 0.22 : 0.4,
        stroke: ch.active ? ch.col : palette.mutedInk,
        strokeWidth: sw,
        objectName: `PID ${ch.label}`,
      });
      elems.push({
        kind: 'text',
        x: round2(pidX),
        y: round2(cy - 10),
        w: round2(pidW),
        h: 20,
        text: ch.label,
        fontSize: 8,
        fontWeight: 'bold',
        color: ch.active ? ch.col : palette.mutedInk,
        align: 'center',
        valign: 'middle',
      });
      elems.push({
        kind: 'polygon',
        closed: false,
        points: [
          { x: round2(pidX + pidW), y: round2(cy) },
          { x: round2(sum2X), y: round2(cy) },
          { x: round2(sum2X), y: round2(yMain + (ch.dy === 0 ? 0 : ch.dy > 0 ? 8 : -8)) },
        ],
        stroke: ch.active ? ch.col : palette.mutedInk,
        strokeWidth: sw * 0.9,
      });
    });

    // Summing node 2 -> Plant G(s)
    elems.push({
      kind: 'ellipse',
      cx: round2(sum2X),
      cy: round2(yMain),
      rx: 7,
      ry: 7,
      fill: palette.cardBg,
      stroke: palette.ink,
      strokeWidth: sw,
    });
    elems.push({
      kind: 'line',
      x1: round2(sum2X + 7),
      y1: round2(yMain),
      x2: round2(plantX),
      y2: round2(yMain),
      stroke: palette.ink,
      strokeWidth: sw,
      arrowEnd: arrow,
    });

    // Plant block
    elems.push({
      kind: 'rect',
      x: round2(plantX),
      y: round2(yMain - 16),
      w: round2(plantW),
      h: 32,
      rx: 4,
      fill: accentColor,
      fillOpacity: 0.16,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Plant G(s)',
    });
    elems.push({
      kind: 'text',
      x: round2(plantX),
      y: round2(yMain - 16),
      w: round2(plantW),
      h: 32,
      text: lang === 'zh' ? '被控对象\nG(s)' : 'Plant\nG(s)',
      fontSize: 8.2,
      fontWeight: 'semibold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Output y(t) and feedback branch
    const fbTapX = plantX + plantW + 14;
    elems.push({
      kind: 'line',
      x1: round2(plantX + plantW),
      y1: round2(yMain),
      x2: round2(outX),
      y2: round2(yMain),
      stroke: palette.ink,
      strokeWidth: sw,
      arrowEnd: arrow,
    });
    elems.push({
      kind: 'text',
      x: round2(fbTapX),
      y: round2(yMain - 14),
      w: 24,
      h: 12,
      text: 'y(t)',
      fontSize: 8.5,
      fontStyle: 'italic',
      fontWeight: 'semibold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Feedback return loop at bottom
    const fbY = innerY + innerH - 18;
    const sensorW = 46;
    const sensorX = (sum1X + fbTapX) / 2 - sensorW / 2;
    elems.push({
      kind: 'polygon',
      closed: false,
      points: [
        { x: round2(fbTapX), y: round2(yMain) },
        { x: round2(fbTapX), y: round2(fbY) },
        { x: round2(sensorX + sensorW), y: round2(fbY) },
      ],
      stroke: palette.secondary,
      strokeWidth: sw,
    });
    elems.push({
      kind: 'rect',
      x: round2(sensorX),
      y: round2(fbY - 9),
      w: sensorW,
      h: 18,
      rx: 3,
      fill: palette.secondary,
      fillOpacity: 0.16,
      stroke: palette.secondary,
      strokeWidth: sw,
    });
    elems.push({
      kind: 'text',
      x: round2(sensorX),
      y: round2(fbY - 9),
      w: sensorW,
      h: 18,
      text: 'H(s)',
      fontSize: 8,
      fontWeight: 'bold',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });
    elems.push({
      kind: 'polygon',
      closed: false,
      points: [
        { x: round2(sensorX), y: round2(fbY) },
        { x: round2(sum1X), y: round2(fbY) },
        { x: round2(sum1X), y: round2(yMain + 8) },
      ],
      stroke: palette.secondary,
      strokeWidth: sw,
      arrowEnd: arrow,
    });

    return elems;
  },
};

export const cantileverBeam: PrimitiveSpec = {
  id: 'cantilever-beam',
  track: 'mechanics',
  nameZh: '悬臂梁弯曲挠度力学模型',
  nameEn: 'Cantilever Beam Deflection Model',
  summaryZh: '依据欧拉-伯努利梁挠曲线方程 w(x) 实时计算悬臂梁弯曲变形、固定端反力矩与载荷分布。',
  summaryEn: 'Euler-Bernoulli cantilever beam bending curve w(x) with hatched encastre wall and tip/distributed load arrows.',
  formulaNote: 'w(x) = P·x²(3L−x) / (6EI)',
  defaultSize: { w: 245, h: 165 },
  defaultParams: {
    tipLoadPct: 55,
    beamLengthRatio: 78,
    loadArrowsCount: 3,
    strokeWidth: 1.5,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'tipLoadPct', labelZh: '端部载荷挠度', labelEn: 'Tip Deflection', type: 'slider', min: 10, max: 90, step: 5, unit: '%' },
    { key: 'beamLengthRatio', labelZh: '悬臂长度比', labelEn: 'Beam Length %', type: 'slider', min: 55, max: 90, step: 5, unit: '%' },
    { key: 'loadArrowsCount', labelZh: '载荷箭矢数', labelEn: 'Load Arrows', type: 'slider', min: 1, max: 5, step: 1 },
    { key: 'strokeWidth', labelZh: '梁轮廓线粗', labelEn: 'Stroke Width', type: 'slider', min: 0.9, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11.5, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const deflPct = numParam(params, 'tipLoadPct', 55, 10, 90) / 100;
    const lenRatio = numParam(params, 'beamLengthRatio', 78, 55, 90) / 100;
    const arrows = Math.round(numParam(params, 'loadArrowsCount', 3, 1, 5));
    const sw = numParam(params, 'strokeWidth', 1.5, 0.8, 2.6);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '悬臂梁弯曲挠度模型',
      'Euler-Bernoulli Cantilever Beam'
    );
    const elems: VectorElement[] = [...headerElements];

    const wallX = innerX + 20;
    const beamLen = (innerW - 36) * lenRatio;
    const yNeutral = innerY + innerH * 0.36;
    const maxDefl = innerH * 0.38 * deflPct;
    const beamHalfH = 7;

    // Fixed wall support + vertical hatch
    elems.push({
      kind: 'line',
      x1: round2(wallX),
      y1: round2(yNeutral - 28),
      x2: round2(wallX),
      y2: round2(yNeutral + 38),
      stroke: palette.ink,
      strokeWidth: 2,
    });
    for (let i = 0; i < 9; i++) {
      const hy = yNeutral - 24 + i * 7.5;
      elems.push({
        kind: 'line',
        x1: round2(wallX),
        y1: round2(hy),
        x2: round2(wallX - 8),
        y2: round2(hy + 6),
        stroke: palette.mutedInk,
        strokeWidth: 0.9,
      });
    }

    // Undeformed neutral reference line
    elems.push({
      kind: 'line',
      x1: round2(wallX),
      y1: round2(yNeutral),
      x2: round2(wallX + beamLen),
      y2: round2(yNeutral),
      stroke: palette.mutedInk,
      strokeWidth: 0.9,
      dashArray: '4 2',
    });

    // Euler-Bernoulli deflected top and bottom surfaces: w(u) = maxDefl * (u^2*(3-u)/2)
    const segs = 14;
    const topPts: Array<{ x: number; y: number }> = [];
    const botPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const wDefl = maxDefl * (u * u * (3 - u) * 0.5);
      const bx = wallX + u * beamLen;
      topPts.push({ x: round2(bx), y: round2(yNeutral - beamHalfH + wDefl) });
      botPts.push({ x: round2(bx), y: round2(yNeutral + beamHalfH + wDefl) });
    }
    const polyPts = [...topPts, ...botPts.reverse()];
    elems.push({
      kind: 'polygon',
      points: polyPts,
      closed: true,
      fill: accentColor,
      fillOpacity: 0.24,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Deflected Cantilever Beam',
    });

    // Load arrows
    for (let k = 0; k < arrows; k++) {
      const u = arrows === 1 ? 1 : 0.25 + (k / (arrows - 1)) * 0.75;
      const wDefl = maxDefl * (u * u * (3 - u) * 0.5);
      const ax = wallX + u * beamLen;
      const ayTip = yNeutral - beamHalfH + wDefl - 2;
      elems.push({
        kind: 'line',
        x1: round2(ax),
        y1: round2(ayTip - 18),
        x2: round2(ax),
        y2: round2(ayTip),
        stroke: palette.secondary,
        strokeWidth: 1.3,
        arrowEnd: 'triangle',
      });
    }

    // Tip deflection indicator
    const tipX = wallX + beamLen;
    elems.push({
      kind: 'line',
      x1: round2(tipX + 6),
      y1: round2(yNeutral),
      x2: round2(tipX + 6),
      y2: round2(yNeutral + maxDefl),
      stroke: palette.ink,
      strokeWidth: 1,
      arrowStart: 'open',
      arrowEnd: 'open',
    });
    elems.push({
      kind: 'text',
      x: round2(tipX + 9),
      y: round2(yNeutral + maxDefl * 0.5 - 7),
      w: 28,
      h: 14,
      text: 'w_max',
      fontSize: clamp(fs * 0.85, 7, 10),
      fontStyle: 'italic',
      color: palette.ink,
      align: 'left',
      valign: 'middle',
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? '固定支座 · 欧拉-伯努利挠曲线' : 'Fixed Support · Euler-Bernoulli Curve',
      fontSize: clamp(fs * 0.88, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    // Keep unused arcCommands/smoothSplineCommands clean? Both used elsewhere; clean module imports.
    void arcCommands;
    void smoothSplineCommands;
    return elems;
  },
};

export const MECHANICS_PRIMITIVES: PrimitiveSpec[] = [
  ballBearing,
  planetaryGear,
  springDamper,
  pidControlLoop,
  cantileverBeam,
];
