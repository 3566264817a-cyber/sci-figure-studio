import { PathCommand, PrimitiveBuildContext, PrimitiveSpec, VectorElement } from '../types/scene';
import {
  arrowParam,
  clamp,
  numParam,
  primitiveFrame,
  project3D,
  round2,
  seededRand,
  smoothSplineCommands,
  strParam,
} from './mathHelpers';

export const semicrystallineLamellae: PrimitiveSpec = {
  id: 'semicrystalline-lamellae',
  track: 'polymer',
  nameZh: '半结晶折叠片晶与无定形区',
  nameEn: 'Semicrystalline Lamellae & Tie Chains',
  summaryZh: '精准绘制片晶折叠链微区（Lamellae）与无定形缠结系带链（Tie Chains），用于阐释结晶度与韧性机理。',
  summaryEn: 'Mathematically folded crystalline lamellae separated by amorphous entangled tie chains.',
  formulaNote: 'Xc = ΔHm / ΔHm⁰',
  defaultSize: { w: 250, h: 190 },
  defaultParams: {
    lamellaeCount: 2,
    chainDensity: 7,
    stemTiltDeg: 14,
    strokeWidth: 1.5,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'lamellaeCount', labelZh: '片晶层数', labelEn: 'Lamellae Layers', type: 'slider', min: 1, max: 3, step: 1 },
    { key: 'chainDensity', labelZh: '无定形链密度', labelEn: 'Tie-Chain Density', type: 'slider', min: 3, max: 12, step: 1 },
    { key: 'stemTiltDeg', labelZh: '折叠链倾角', labelEn: 'Chain Tilt', type: 'slider', min: 0, max: 28, step: 2, unit: '°' },
    { key: 'strokeWidth', labelZh: '线条粗细', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.8, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 12, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '半结晶折叠片晶结构',
      'Semicrystalline Lamellae'
    );
    const layers = Math.round(numParam(params, 'lamellaeCount', 2, 1, 3));
    const density = Math.round(numParam(params, 'chainDensity', 7, 3, 12));
    const tiltDeg = numParam(params, 'stemTiltDeg', 14, 0, 28);
    const sw = numParam(params, 'strokeWidth', 1.5, 0.8, 3);
    const fs = numParam(params, 'fontSize', 9, 7, 13);

    const elems: VectorElement[] = [...headerElements];
    const plotX = innerX + 8;
    const plotW = innerW - 16;
    const labelColW = clamp(innerW * 0.26, 46, 68);
    const drawW = Math.max(60, plotW - labelColW);
    const totalH = innerH - 6;
    const bandCount = layers * 2 + 1; // amorphous, crystal, amorphous...
    const unitH = totalH / bandCount;
    const lamellaH = clamp(unitH * 1.12, 18, totalH * 0.42);
    const tiltDx = Math.tan((tiltDeg * Math.PI) / 180) * (lamellaH * 0.48);

    const crystalCentersY: number[] = [];
    for (let i = 0; i < layers; i++) {
      const cy = innerY + ((i * 2 + 1.5) / bandCount) * totalH;
      crystalCentersY.push(cy);
    }

    // Amorphous entangled tie-chains drawn first (behind/between lamellae)
    const rand = seededRand(layers * 37 + density * 13 + tiltDeg);
    const zones: Array<{ yTop: number; yBot: number }> = [];
    for (let i = 0; i <= layers; i++) {
      const yTop = i === 0 ? innerY + 2 : crystalCentersY[i - 1] + lamellaH * 0.48;
      const yBot = i === layers ? innerY + totalH - 2 : crystalCentersY[i] - lamellaH * 0.48;
      if (yBot - yTop > 6) zones.push({ yTop, yBot });
    }

    zones.forEach((zone, zi) => {
      for (let c = 0; c < density; c++) {
        const pts: Array<{ x: number; y: number }> = [];
        const segs = 6;
        const startX = plotX + 6 + (c / Math.max(1, density - 1)) * (drawW - 12);
        const goDown = c % 2 === 0;
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const jitterX = (rand() - 0.5) * (drawW / density) * 1.45;
          const baseX = clamp(startX + jitterX + Math.sin(t * Math.PI * 2 + c) * 6, plotX + 4, plotX + drawW - 4);
          const waveY = goDown
            ? zone.yTop + (zone.yBot - zone.yTop) * (0.15 + 0.7 * (0.5 - 0.5 * Math.cos(t * Math.PI + rand() * 0.9)))
            : zone.yBot - (zone.yBot - zone.yTop) * (0.15 + 0.7 * (0.5 - 0.5 * Math.cos(t * Math.PI + rand() * 0.9)));
          pts.push({ x: round2(baseX), y: round2(clamp(waveY, zone.yTop + 1, zone.yBot - 1)) });
        }
        elems.push({
          kind: 'path',
          commands: smoothSplineCommands(pts, 0.55),
          stroke: c % 3 === 0 ? palette.secondary : palette.mutedInk,
          strokeWidth: round2(sw * 0.8),
          dashArray: c % 4 === 0 ? '3 2' : undefined,
          objectName: `Amorphous Chain ${zi}-${c}`,
        });
      }
    });

    // Folded crystalline lamellae
    crystalCentersY.forEach((cy, li) => {
      const topY = cy - lamellaH * 0.45;
      const botY = cy + lamellaH * 0.45;

      // Subtle crystal slab highlight box
      elems.push({
        kind: 'rect',
        x: round2(plotX),
        y: round2(topY - 2),
        w: round2(drawW),
        h: round2(lamellaH * 0.9 + 4),
        rx: 4,
        fill: accentColor,
        fillOpacity: palette.isDark ? 0.14 : 0.08,
        stroke: accentColor,
        strokeWidth: 0.7,
        dashArray: '3 2',
        objectName: `Lamella Slab ${li + 1}`,
      });

      const stemCount = Math.max(8, Math.floor(drawW / 12));
      const stepX = (drawW - 20) / stemCount;
      const cmds: PathCommand[] = [];

      for (let s = 0; s < stemCount; s++) {
        const sxTop = plotX + 10 + s * stepX + tiltDx * 0.5;
        const sxBot = plotX + 10 + s * stepX - tiltDx * 0.5;
        const goingDown = s % 2 === 0;

        if (s === 0) {
          cmds.push({ type: 'M', x: round2(sxTop), y: round2(topY) });
        }
        if (goingDown) {
          cmds.push({ type: 'L', x: round2(sxBot), y: round2(botY) });
          if (s < stemCount - 1) {
            const nextBot = plotX + 10 + (s + 1) * stepX - tiltDx * 0.5;
            const midX = (sxBot + nextBot) / 2;
            cmds.push({
              type: 'C',
              x1: round2(sxBot),
              y1: round2(botY + 7),
              x2: round2(nextBot),
              y2: round2(botY + 7),
              x: round2(nextBot),
              y: round2(botY),
            });
            void midX;
          }
        } else {
          cmds.push({ type: 'L', x: round2(sxTop), y: round2(topY) });
          if (s < stemCount - 1) {
            const nextTop = plotX + 10 + (s + 1) * stepX + tiltDx * 0.5;
            cmds.push({
              type: 'C',
              x1: round2(sxTop),
              y1: round2(topY - 7),
              x2: round2(nextTop),
              y2: round2(topY - 7),
              x: round2(nextTop),
              y: round2(topY),
            });
          }
        }
      }

      elems.push({
        kind: 'path',
        commands: cmds,
        stroke: accentColor,
        strokeWidth: round2(sw * 1.15),
        objectName: `Folded Chain ${li + 1}`,
      });
    });

    // Right-hand phase callout labels
    const labelX = plotX + drawW + 6;
    if (crystalCentersY.length > 0) {
      const cy = crystalCentersY[0];
      elems.push({
        kind: 'text',
        x: round2(labelX),
        y: round2(cy - 10),
        w: round2(labelColW - 4),
        h: 20,
        text: lang === 'zh' ? '折叠片晶区\n(Crystalline)' : 'Crystalline\nLamella',
        fontSize: clamp(fs * 0.85, 7, 10),
        fontWeight: 'semibold',
        color: accentColor,
        align: 'left',
        valign: 'middle',
      });
    }
    if (zones.length > 0) {
      const zy = (zones[0].yTop + zones[0].yBot) / 2;
      elems.push({
        kind: 'text',
        x: round2(labelX),
        y: round2(zy - 10),
        w: round2(labelColW - 4),
        h: 20,
        text: lang === 'zh' ? '无定形缠结区\n(Amorphous)' : 'Amorphous\nTie-Chains',
        fontSize: clamp(fs * 0.82, 7, 10),
        color: palette.secondary,
        align: 'left',
        valign: 'middle',
      });
    }

    return elems;
  },
};

export const crystalUnitCell: PrimitiveSpec = {
  id: 'crystal-unit-cell',
  track: 'polymer',
  nameZh: 'FCC / BCC / SC 晶体晶胞',
  nameEn: 'FCC / BCC / SC Crystal Unit Cell',
  summaryZh: '基于 3D 斜二测投影与画家深度排序精确绘制简单立方、体心立方与面心立方晶体晶胞。',
  summaryEn: '3D-projected SC, BCC, and FCC crystal lattice with painter depth sorting and optional supercell layers.',
  formulaNote: 'FCC: 4 atoms/cell · BCC: 2 atoms/cell',
  defaultSize: { w: 220, h: 195 },
  defaultParams: {
    latticeType: 'FCC',
    cellLayers: 1,
    atomRadius: 9,
    viewTiltDeg: 22,
    strokeWidth: 1.2,
  },
  paramDefs: [
    {
      key: 'latticeType',
      labelZh: '晶格类型',
      labelEn: 'Lattice Type',
      type: 'select',
      options: [
        { value: 'FCC', labelZh: 'FCC 面心立方', labelEn: 'FCC Face-Centered' },
        { value: 'BCC', labelZh: 'BCC 体心立方', labelEn: 'BCC Body-Centered' },
        { value: 'SC', labelZh: 'SC 简单立方', labelEn: 'SC Simple Cubic' },
      ],
    },
    { key: 'cellLayers', labelZh: '晶胞超胞数', labelEn: 'Supercell X', type: 'slider', min: 1, max: 2, step: 1 },
    { key: 'atomRadius', labelZh: '原子球半径', labelEn: 'Atom Radius', type: 'slider', min: 5, max: 14, step: 1, unit: 'pt' },
    { key: 'viewTiltDeg', labelZh: '立体俯仰角', labelEn: '3D Pitch', type: 'slider', min: 10, max: 38, step: 2, unit: '°' },
    { key: 'strokeWidth', labelZh: '键合线粗细', labelEn: 'Bond Width', type: 'slider', min: 0.7, max: 2.4, step: 0.1, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const latticeType = strParam(params, 'latticeType', 'FCC');
    const nx = Math.round(numParam(params, 'cellLayers', 1, 1, 2));
    const atomR = numParam(params, 'atomRadius', 9, 5, 14);
    const pitchDeg = numParam(params, 'viewTiltDeg', 22, 10, 38);
    const sw = numParam(params, 'strokeWidth', 1.2, 0.6, 2.5);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      `${latticeType} 晶体晶胞模型`,
      `${latticeType} Crystal Unit Cell`
    );

    const elems: VectorElement[] = [...headerElements];
    const yaw = (28 * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cellSize = clamp(Math.min(innerW / (nx * 1.48), innerH * 0.58), 32, 84);
    const centerX = innerX + innerW * 0.5;
    const centerY = innerY + innerH * 0.52;

    const proj = (ux: number, uy: number, uz: number) => {
      const ox = (ux - nx * 0.5) * cellSize;
      const oy = (0.5 - uy) * cellSize;
      const oz = (uz - 0.5) * cellSize;
      const p = project3D(ox, oy, oz, yaw, pitch);
      return { x: round2(centerX + p.x), y: round2(centerY + p.y), depth: p.depth };
    };

    // Draw edges for each unit cell
    interface EdgeItem {
      p1: { x: number; y: number; depth: number };
      p2: { x: number; y: number; depth: number };
      depth: number;
    }
    const edges: EdgeItem[] = [];
    for (let cxIdx = 0; cxIdx < nx; cxIdx++) {
      const corners = [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
        [0, 1, 1],
      ].map(([dx, dy, dz]) => proj(cxIdx + dx, dy, dz));
      const pairs: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      pairs.forEach(([a, b]) => {
        edges.push({
          p1: corners[a],
          p2: corners[b],
          depth: (corners[a].depth + corners[b].depth) / 2,
        });
      });
    }

    // Collect atoms with unique coordinates
    interface Atom3D {
      key: string;
      x: number;
      y: number;
      depth: number;
      role: 'corner' | 'center';
    }
    const atomMap = new Map<string, Atom3D>();
    const addAtom = (ux: number, uy: number, uz: number, role: 'corner' | 'center') => {
      const k = `${ux.toFixed(2)},${uy.toFixed(2)},${uz.toFixed(2)}`;
      if (atomMap.has(k)) return;
      const p = proj(ux, uy, uz);
      atomMap.set(k, { key: k, ...p, role });
    };

    for (let cxIdx = 0; cxIdx < nx; cxIdx++) {
      for (let ix = 0; ix <= 1; ix++) {
        for (let iy = 0; iy <= 1; iy++) {
          for (let iz = 0; iz <= 1; iz++) {
            addAtom(cxIdx + ix, iy, iz, 'corner');
          }
        }
      }
      if (latticeType === 'BCC') {
        addAtom(cxIdx + 0.5, 0.5, 0.5, 'center');
      } else if (latticeType === 'FCC') {
        addAtom(cxIdx + 0.5, 0.5, 0, 'center');
        addAtom(cxIdx + 0.5, 0.5, 1, 'center');
        addAtom(cxIdx + 0.5, 0, 0.5, 'center');
        addAtom(cxIdx + 0.5, 1, 0.5, 'center');
        addAtom(cxIdx + 0, 0.5, 0.5, 'center');
        addAtom(cxIdx + 1, 0.5, 0.5, 'center');
      }
    }

    // Sort back edges first, then atoms sorted back-to-front
    edges.sort((a, b) => a.depth - b.depth);
    edges.forEach((e, idx) => {
      elems.push({
        kind: 'line',
        x1: e.p1.x,
        y1: e.p1.y,
        x2: e.p2.x,
        y2: e.p2.y,
        stroke: palette.mutedInk,
        strokeWidth: sw,
        dashArray: e.depth < 0 ? '3 2' : undefined,
        objectName: `Lattice Edge ${idx}`,
      });
    });

    const sortedAtoms = Array.from(atomMap.values()).sort((a, b) => a.depth - b.depth);
    const scaledR = clamp(atomR * (nx === 2 ? 0.78 : 1), 4, 14);
    sortedAtoms.forEach((atom, idx) => {
      const fill = atom.role === 'corner' ? accentColor : palette.secondary;
      elems.push({
        kind: 'ellipse',
        cx: atom.x,
        cy: atom.y,
        rx: round2(scaledR),
        ry: round2(scaledR),
        fill,
        stroke: palette.ink,
        strokeWidth: round2(sw * 0.8),
        objectName: `Atom ${atom.role} ${idx}`,
      });
      // Specular highlight dot for crisp 3D depth without gradients
      elems.push({
        kind: 'ellipse',
        cx: round2(atom.x - scaledR * 0.3),
        cy: round2(atom.y - scaledR * 0.3),
        rx: round2(Math.max(1.4, scaledR * 0.24)),
        ry: round2(Math.max(1.4, scaledR * 0.24)),
        fill: '#FFFFFF',
        fillOpacity: 0.72,
      });
    });

    // Bottom lattice parameter label
    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text:
        lang === 'zh'
          ? `晶格参数 a · 配位数 ${latticeType === 'FCC' ? 12 : latticeType === 'BCC' ? 8 : 6}`
          : `Lattice a · CN = ${latticeType === 'FCC' ? 12 : latticeType === 'BCC' ? 8 : 6}`,
      fontSize: 8.5,
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const tensileDogbone: PrimitiveSpec = {
  id: 'tensile-dogbone',
  track: 'polymer',
  nameZh: '高分子拉伸哑铃样条（含细颈）',
  nameEn: 'Polymer Tensile Dumbbell Specimen',
  summaryZh: '依据 ISO 527 / ASTM D638 数学圆角曲线生成哑铃样条，实时调节细颈应变与应力集中标注。',
  summaryEn: 'ASTM D638 / ISO 527 tensile dumbbell geometry with parametric necking strain and gauge marks.',
  formulaNote: 'ε = ΔL / L₀ · σ = F / A₀',
  defaultSize: { w: 260, h: 165 },
  defaultParams: {
    neckStrainPct: 38,
    gaugeWidthRatio: 44,
    strokeWidth: 1.5,
    fontSize: 9,
    arrowStyle: 'triangle',
  },
  paramDefs: [
    { key: 'neckStrainPct', labelZh: '细颈变形率', labelEn: 'Necking Strain', type: 'slider', min: 0, max: 75, step: 5, unit: '%' },
    { key: 'gaugeWidthRatio', labelZh: '标距段宽度比', labelEn: 'Gauge Width Ratio', type: 'slider', min: 30, max: 60, step: 2, unit: '%' },
    { key: 'strokeWidth', labelZh: '轮廓线粗', labelEn: 'Outline Width', type: 'slider', min: 0.8, max: 2.8, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 12, step: 0.5, unit: 'pt' },
    {
      key: 'arrowStyle',
      labelZh: '载荷箭头风格',
      labelEn: 'Arrow Style',
      type: 'select',
      options: [
        { value: 'triangle', labelZh: '实心三角箭头', labelEn: 'Triangle' },
        { value: 'stealth', labelZh: '燕尾科研箭头', labelEn: 'Stealth' },
        { value: 'open', labelZh: '开放线箭头', labelEn: 'Open' },
      ],
    },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const neckPct = numParam(params, 'neckStrainPct', 38, 0, 75);
    const gaugeRatio = numParam(params, 'gaugeWidthRatio', 44, 30, 60) / 100;
    const sw = numParam(params, 'strokeWidth', 1.5, 0.8, 3);
    const fs = numParam(params, 'fontSize', 9, 7, 12);
    const arrow = arrowParam(params, 'triangle');

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '高分子拉伸哑铃样条（细颈）',
      'Tensile Dumbbell & Necking'
    );
    const elems: VectorElement[] = [...headerElements];

    const arrowZone = 26;
    const specX = innerX + arrowZone;
    const specW = Math.max(80, innerW - arrowZone * 2);
    const cy = innerY + innerH * 0.48;
    const gripHalfH = clamp(innerH * 0.28, 18, 34);
    const gaugeHalfH = gripHalfH * gaugeRatio;
    const neckFactor = 1 - (neckPct / 100) * 0.45;
    const neckHalfH = Math.max(4, gaugeHalfH * neckFactor);

    const x0 = specX;
    const x1 = specX + specW * 0.18; // end of left grip
    const x2 = specX + specW * 0.30; // start of parallel gauge
    const xNeckL = specX + specW * 0.41;
    const xMid = specX + specW * 0.5;
    const xNeckR = specX + specW * 0.59;
    const x3 = specX + specW * 0.70;
    const x4 = specX + specW * 0.82;
    const x5 = specX + specW;

    // Smooth symmetric dogbone path using exact cubic transitions
    const cmds: PathCommand[] = [
      { type: 'M', x: round2(x0), y: round2(cy - gripHalfH) },
      { type: 'L', x: round2(x1), y: round2(cy - gripHalfH) },
      {
        type: 'C',
        x1: round2(x1 + (x2 - x1) * 0.55),
        y1: round2(cy - gripHalfH),
        x2: round2(x1 + (x2 - x1) * 0.45),
        y2: round2(cy - gaugeHalfH),
        x: round2(x2),
        y: round2(cy - gaugeHalfH),
      },
      { type: 'L', x: round2(xNeckL), y: round2(cy - gaugeHalfH) },
      {
        type: 'C',
        x1: round2(xNeckL + (xMid - xNeckL) * 0.5),
        y1: round2(cy - gaugeHalfH),
        x2: round2(xMid - (xMid - xNeckL) * 0.45),
        y2: round2(cy - neckHalfH),
        x: round2(xMid),
        y: round2(cy - neckHalfH),
      },
      {
        type: 'C',
        x1: round2(xMid + (xNeckR - xMid) * 0.45),
        y1: round2(cy - neckHalfH),
        x2: round2(xNeckR - (xNeckR - xMid) * 0.5),
        y2: round2(cy - gaugeHalfH),
        x: round2(xNeckR),
        y: round2(cy - gaugeHalfH),
      },
      { type: 'L', x: round2(x3), y: round2(cy - gaugeHalfH) },
      {
        type: 'C',
        x1: round2(x3 + (x4 - x3) * 0.55),
        y1: round2(cy - gaugeHalfH),
        x2: round2(x3 + (x4 - x3) * 0.45),
        y2: round2(cy - gripHalfH),
        x: round2(x4),
        y: round2(cy - gripHalfH),
      },
      { type: 'L', x: round2(x5), y: round2(cy - gripHalfH) },
      { type: 'L', x: round2(x5), y: round2(cy + gripHalfH) },
      { type: 'L', x: round2(x4), y: round2(cy + gripHalfH) },
      {
        type: 'C',
        x1: round2(x3 + (x4 - x3) * 0.45),
        y1: round2(cy + gripHalfH),
        x2: round2(x3 + (x4 - x3) * 0.55),
        y2: round2(cy + gaugeHalfH),
        x: round2(x3),
        y: round2(cy + gaugeHalfH),
      },
      { type: 'L', x: round2(xNeckR), y: round2(cy + gaugeHalfH) },
      {
        type: 'C',
        x1: round2(xNeckR - (xNeckR - xMid) * 0.5),
        y1: round2(cy + gaugeHalfH),
        x2: round2(xMid + (xNeckR - xMid) * 0.45),
        y2: round2(cy + neckHalfH),
        x: round2(xMid),
        y: round2(cy + neckHalfH),
      },
      {
        type: 'C',
        x1: round2(xMid - (xMid - xNeckL) * 0.45),
        y1: round2(cy + neckHalfH),
        x2: round2(xNeckL + (xMid - xNeckL) * 0.5),
        y2: round2(cy + gaugeHalfH),
        x: round2(xNeckL),
        y: round2(cy + gaugeHalfH),
      },
      { type: 'L', x: round2(x2), y: round2(cy + gaugeHalfH) },
      {
        type: 'C',
        x1: round2(x1 + (x2 - x1) * 0.45),
        y1: round2(cy + gaugeHalfH),
        x2: round2(x1 + (x2 - x1) * 0.55),
        y2: round2(cy + gripHalfH),
        x: round2(x1),
        y: round2(cy + gripHalfH),
      },
      { type: 'L', x: round2(x0), y: round2(cy + gripHalfH) },
      { type: 'Z' },
    ];

    elems.push({
      kind: 'path',
      commands: cmds,
      fill: accentColor,
      fillOpacity: palette.isDark ? 0.24 : 0.16,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Dumbbell Specimen',
    });

    // Molecular orientation lines inside necking zone when neckPct > 5
    if (neckPct > 5) {
      for (let i = -1; i <= 1; i++) {
        const ly = cy + i * (neckHalfH * 0.42);
        elems.push({
          kind: 'line',
          x1: round2(xMid - 14),
          y1: round2(ly),
          x2: round2(xMid + 14),
          y2: round2(ly),
          stroke: palette.secondary,
          strokeWidth: round2(sw * 0.75),
          dashArray: '3 2',
        });
      }
    }

    // Tensile Force Arrows F
    elems.push({
      kind: 'line',
      x1: round2(x0 - 2),
      y1: round2(cy),
      x2: round2(innerX + 2),
      y2: round2(cy),
      stroke: palette.secondary,
      strokeWidth: round2(sw * 1.25),
      arrowEnd: arrow,
      objectName: 'Tensile Force Left',
    });
    elems.push({
      kind: 'line',
      x1: round2(x5 + 2),
      y1: round2(cy),
      x2: round2(innerX + innerW - 2),
      y2: round2(cy),
      stroke: palette.secondary,
      strokeWidth: round2(sw * 1.25),
      arrowEnd: arrow,
      objectName: 'Tensile Force Right',
    });
    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(cy - 18),
      w: 22,
      h: 12,
      text: 'F',
      fontSize: fs,
      fontWeight: 'bold',
      fontStyle: 'italic',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });
    elems.push({
      kind: 'text',
      x: round2(innerX + innerW - 22),
      y: round2(cy - 18),
      w: 22,
      h: 12,
      text: 'F',
      fontSize: fs,
      fontWeight: 'bold',
      fontStyle: 'italic',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });

    // Gauge length L0 dimension bar
    const dimY = cy + gripHalfH + 10;
    elems.push({
      kind: 'line',
      x1: round2(x2),
      y1: round2(cy + gaugeHalfH + 2),
      x2: round2(x2),
      y2: round2(dimY + 3),
      stroke: palette.mutedInk,
      strokeWidth: 0.9,
    });
    elems.push({
      kind: 'line',
      x1: round2(x3),
      y1: round2(cy + gaugeHalfH + 2),
      x2: round2(x3),
      y2: round2(dimY + 3),
      stroke: palette.mutedInk,
      strokeWidth: 0.9,
    });
    elems.push({
      kind: 'line',
      x1: round2(x2),
      y1: round2(dimY),
      x2: round2(x3),
      y2: round2(dimY),
      stroke: palette.mutedInk,
      strokeWidth: 1,
      arrowStart: 'open',
      arrowEnd: 'open',
    });
    elems.push({
      kind: 'text',
      x: round2(x2),
      y: round2(dimY + 3),
      w: round2(x3 - x2),
      h: 14,
      text: lang === 'zh' ? `标距 L₀ · 细颈 ${neckPct}%` : `Gauge L₀ · Neck ${neckPct}%`,
      fontSize: clamp(fs * 0.88, 7, 10.5),
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const copolymerChain: PrimitiveSpec = {
  id: 'copolymer-chain',
  track: 'polymer',
  nameZh: '共聚物链段与高分子结构式',
  nameEn: 'Block Copolymer Chain Architecture',
  summaryZh: '按嵌段比例与聚合度自动生成 A-b-B 嵌段/接枝共聚物骨架键线图、侧基环与重复单元括号。',
  summaryEn: 'Parametric A-b-B block / graft copolymer chemical backbone with repeat brackets and functional side groups.',
  formulaNote: '-[A]ₘ-[B]ₙ-',
  defaultSize: { w: 265, h: 165 },
  defaultParams: {
    repeatCount: 8,
    blockRatioPct: 50,
    graftDensity: 2,
    strokeWidth: 1.5,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'repeatCount', labelZh: '主链重复单元数', labelEn: 'Repeat Units', type: 'slider', min: 4, max: 12, step: 1 },
    { key: 'blockRatioPct', labelZh: 'A 嵌段比例', labelEn: 'Block A Ratio', type: 'slider', min: 25, max: 75, step: 5, unit: '%' },
    { key: 'graftDensity', labelZh: '官能团接枝密度', labelEn: 'Side-Group Density', type: 'slider', min: 1, max: 3, step: 1 },
    { key: 'strokeWidth', labelZh: '键线粗细', labelEn: 'Bond Width', type: 'slider', min: 0.9, max: 2.6, step: 0.1, unit: 'pt' },
    { key: 'fontSize', labelZh: '基团字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 12, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const totalUnits = Math.round(numParam(params, 'repeatCount', 8, 4, 12));
    const ratioA = numParam(params, 'blockRatioPct', 50, 25, 75) / 100;
    const graftDensity = Math.round(numParam(params, 'graftDensity', 2, 1, 3));
    const sw = numParam(params, 'strokeWidth', 1.5, 0.8, 2.8);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '嵌段共聚物分子链段示意图',
      'Block Copolymer Architecture'
    );
    const elems: VectorElement[] = [...headerElements];

    const splitIdx = clamp(Math.round(totalUnits * ratioA), 1, totalUnits - 1);
    const startX = innerX + 18;
    const endX = innerX + innerW - 18;
    const spanW = endX - startX;
    const backboneY = innerY + innerH * 0.54;
    const zigH = clamp(innerH * 0.11, 7, 13);
    const stepX = spanW / (totalUnits * 2);

    // Draw zig-zag C-C backbone
    for (let i = 0; i < totalUnits * 2; i++) {
      const x1 = round2(startX + i * stepX);
      const x2 = round2(startX + (i + 1) * stepX);
      const y1 = round2(backboneY + (i % 2 === 0 ? -zigH : zigH));
      const y2 = round2(backboneY + ((i + 1) % 2 === 0 ? -zigH : zigH));
      const isA = i < splitIdx * 2;
      const color = isA ? accentColor : palette.secondary;

      elems.push({
        kind: 'line',
        x1,
        y1,
        x2,
        y2,
        stroke: color,
        strokeWidth: sw,
        objectName: `Backbone Bond ${i}`,
      });

      // Side group on peak or valley
      const unitIdx = Math.floor(i / 2);
      if (i % 2 === 1 && unitIdx % Math.max(1, 4 - graftDensity) === 0) {
        if (isA) {
          // Aromatic / hex ring side pendant (Block A)
          const ringR = clamp(innerH * 0.085, 6, 10);
          const cyRing = y1 - ringR - 10;
          elems.push({
            kind: 'line',
            x1,
            y1,
            x2: x1,
            y2: round2(cyRing + ringR),
            stroke: color,
            strokeWidth: round2(sw * 0.85),
          });
          const hexPts = Array.from({ length: 6 }, (_, k) => {
            const ang = (k * Math.PI) / 3 - Math.PI / 2;
            return { x: round2(x1 + ringR * Math.cos(ang)), y: round2(cyRing + ringR * Math.sin(ang)) };
          });
          elems.push({
            kind: 'polygon',
            points: hexPts,
            closed: true,
            fill: color,
            fillOpacity: 0.18,
            stroke: color,
            strokeWidth: round2(sw * 0.85),
          });
          elems.push({
            kind: 'ellipse',
            cx: x1,
            cy: round2(cyRing),
            rx: round2(ringR * 0.48),
            ry: round2(ringR * 0.48),
            stroke: color,
            strokeWidth: round2(sw * 0.65),
          });
        } else {
          // Polar functional group pendant (Block B)
          const cyNode = y2 + 17;
          elems.push({
            kind: 'line',
            x1: x2,
            y1: y2,
            x2: x2,
            y2: round2(cyNode - 6),
            stroke: color,
            strokeWidth: round2(sw * 0.85),
          });
          elems.push({
            kind: 'rect',
            x: round2(x2 - 9),
            y: round2(cyNode - 6),
            w: 18,
            h: 12,
            rx: 4,
            fill: color,
            fillOpacity: 0.2,
            stroke: color,
            strokeWidth: round2(sw * 0.85),
          });
          elems.push({
            kind: 'text',
            x: round2(x2 - 9),
            y: round2(cyNode - 6),
            w: 18,
            h: 12,
            text: 'X',
            fontSize: clamp(fs * 0.8, 7, 9.5),
            fontWeight: 'bold',
            color,
            align: 'center',
            valign: 'middle',
          });
        }
      }
    }

    // Repeat brackets for Block A and Block B
    const splitX = round2(startX + splitIdx * 2 * stepX);
    const brkTop = backboneY - zigH - 28;
    const brkBot = backboneY + zigH + 26;
    const drawBracket = (bx: number, dir: 1 | -1, color: string) => {
      elems.push({
        kind: 'polygon',
        closed: false,
        points: [
          { x: round2(bx + dir * 5), y: round2(brkTop) },
          { x: round2(bx), y: round2(brkTop) },
          { x: round2(bx), y: round2(brkBot) },
          { x: round2(bx + dir * 5), y: round2(brkBot) },
        ],
        stroke: color,
        strokeWidth: 1.1,
      });
    };
    drawBracket(startX - 3, 1, accentColor);
    drawBracket(splitX - 2, -1, accentColor);
    drawBracket(splitX + 2, 1, palette.secondary);
    drawBracket(endX + 3, -1, palette.secondary);

    elems.push({
      kind: 'text',
      x: round2(startX),
      y: round2(brkBot + 2),
      w: round2(splitX - startX),
      h: 14,
      text: lang === 'zh' ? `刚性嵌段 A (m=${splitIdx})` : `Block A (m=${splitIdx})`,
      fontSize: clamp(fs * 0.88, 7, 10.5),
      fontWeight: 'semibold',
      color: accentColor,
      align: 'center',
      valign: 'middle',
    });
    elems.push({
      kind: 'text',
      x: round2(splitX),
      y: round2(brkBot + 2),
      w: round2(endX - splitX),
      h: 14,
      text: lang === 'zh' ? `柔性嵌段 B (n=${totalUnits - splitIdx})` : `Block B (n=${totalUnits - splitIdx})`,
      fontSize: clamp(fs * 0.88, 7, 10.5),
      fontWeight: 'semibold',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const grapheneCnt: PrimitiveSpec = {
  id: 'graphene-cnt',
  track: 'polymer',
  nameZh: '碳纳米管 / 石墨烯六元环网格',
  nameEn: 'Graphene & CNT Hexagonal Lattice',
  summaryZh: '精确计算 sp² 碳六元环蜂窝坐标，可通过管壁卷曲度滑块平滑切换平面石墨烯与单壁碳纳米管投影。',
  summaryEn: 'Exact sp² hexagonal honeycomb lattice morphing smoothly between planar graphene and cylindrical CNT projection.',
  formulaNote: 'Ch = n·a₁ + m·a₂',
  defaultSize: { w: 245, h: 180 },
  defaultParams: {
    ringsX: 6,
    ringsY: 4,
    tubeCurvaturePct: 55,
    atomSize: 3.2,
    strokeWidth: 1.2,
  },
  paramDefs: [
    { key: 'ringsX', labelZh: '轴向六元环数', labelEn: 'Axial Rings', type: 'slider', min: 4, max: 9, step: 1 },
    { key: 'ringsY', labelZh: '径向六元环数', labelEn: 'Radial Rings', type: 'slider', min: 3, max: 6, step: 1 },
    { key: 'tubeCurvaturePct', labelZh: '碳管卷曲度', labelEn: 'CNT Curvature', type: 'slider', min: 0, max: 100, step: 5, unit: '%' },
    { key: 'atomSize', labelZh: '碳原子半径', labelEn: 'Carbon Radius', type: 'slider', min: 1.5, max: 5, step: 0.3, unit: 'pt' },
    { key: 'strokeWidth', labelZh: 'C-C 键线粗', labelEn: 'Bond Width', type: 'slider', min: 0.7, max: 2.2, step: 0.1, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const cols = Math.round(numParam(params, 'ringsX', 6, 4, 9));
    const rows = Math.round(numParam(params, 'ringsY', 4, 3, 6));
    const curv = numParam(params, 'tubeCurvaturePct', 55, 0, 100) / 100;
    const atomR = numParam(params, 'atomSize', 3.2, 1.5, 5);
    const sw = numParam(params, 'strokeWidth', 1.2, 0.6, 2.5);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      curv > 0.2 ? '碳纳米管 sp² 晶格投影' : '石墨烯六元环网格',
      curv > 0.2 ? 'Carbon Nanotube Lattice' : 'Graphene Honeycomb Sheet'
    );
    const elems: VectorElement[] = [...headerElements];

    const bondLen = clamp(Math.min((innerW - 24) / (cols * 1.55 + 1), (innerH - 30) / (rows * 1.75 + 0.5)), 8, 22);
    const flatW = (cols * 1.5 + 0.5) * bondLen;
    const flatH = rows * Math.sqrt(3) * bondLen;
    const originX = innerX + (innerW - flatW) * 0.5;
    const cyMid = innerY + (innerH - 16) * 0.5;

    const mapPt = (gx: number, gy: number) => {
      const normalizedY = (gy - flatH / 2) / Math.max(1, flatH / 2); // -1..1
      const theta = normalizedY * (Math.PI * 0.47 * curv);
      const radiusY = flatH / (2 * Math.max(0.001, Math.PI * 0.47 * curv));
      const py = curv > 0.04 ? Math.sin(theta) * radiusY : gy - flatH / 2;
      const depth = curv > 0.04 ? Math.cos(theta) : 1;
      const px = gx + (1 - depth) * 4 * curv;
      return { x: round2(originX + px), y: round2(cyMid + py), depth };
    };

    const nodeMap = new Map<string, { x: number; y: number; depth: number }>();
    const edgeSet = new Set<string>();
    const edges: Array<{ a: string; b: string }> = [];

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const cx = (c * 1.5 + 1) * bondLen;
        const cy = (r + (c % 2) * 0.5 + 0.5) * Math.sqrt(3) * bondLen;
        const keys: string[] = [];
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const vx = cx + bondLen * Math.cos(ang);
          const vy = cy + bondLen * Math.sin(ang);
          const key = `${Math.round(vx * 2)},${Math.round(vy * 2)}`;
          if (!nodeMap.has(key)) {
            nodeMap.set(key, mapPt(vx, vy));
          }
          keys.push(key);
        }
        for (let k = 0; k < 6; k++) {
          const ka = keys[k];
          const kb = keys[(k + 1) % 6];
          const eKey = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
          if (!edgeSet.has(eKey)) {
            edgeSet.add(eKey);
            edges.push({ a: ka, b: kb });
          }
        }
      }
    }

    edges.forEach(({ a, b }, idx) => {
      const pa = nodeMap.get(a)!;
      const pb = nodeMap.get(b)!;
      const avgDepth = (pa.depth + pb.depth) / 2;
      elems.push({
        kind: 'line',
        x1: pa.x,
        y1: pa.y,
        x2: pb.x,
        y2: pb.y,
        stroke: avgDepth < 0.72 ? palette.mutedInk : accentColor,
        strokeWidth: round2(sw * (0.65 + 0.35 * avgDepth)),
        objectName: `C-C Bond ${idx}`,
      });
    });

    nodeMap.forEach((pt, key) => {
      const r = round2(atomR * (0.7 + 0.3 * pt.depth));
      elems.push({
        kind: 'ellipse',
        cx: pt.x,
        cy: pt.y,
        rx: r,
        ry: r,
        fill: pt.depth < 0.72 ? palette.mutedInk : palette.ink,
        stroke: palette.canvasBg,
        strokeWidth: 0.5,
        objectName: `Carbon ${key}`,
      });
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text:
        curv > 0.2
          ? lang === 'zh'
            ? `sp² 碳管卷曲投影 · 曲率 ${Math.round(curv * 100)}%`
            : `CNT Curvature ${Math.round(curv * 100)}%`
          : lang === 'zh'
          ? '单层石墨烯 sp² 蜂窝网络'
          : 'Planar Graphene sp² Honeycomb',
      fontSize: 8.5,
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const nanocompositeInterphase: PrimitiveSpec = {
  id: 'nanocomposite-interphase',
  track: 'polymer',
  nameZh: '纳米复合材料分散与界面相',
  nameEn: 'Nanocomposite Filler & Interphase',
  summaryZh: '描绘基体中纳米填料（片层/颗粒）、界面过渡层（Interphase）与应力/导热渗流通道。',
  summaryEn: 'Polymer matrix with dispersed nanofillers, interfacial shells, and percolation load-transfer pathways.',
  formulaNote: 'φc = percolation threshold',
  defaultSize: { w: 235, h: 175 },
  defaultParams: {
    fillerCount: 6,
    interphaseThickness: 4.5,
    alignmentPct: 65,
    strokeWidth: 1.3,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'fillerCount', labelZh: '纳米片层数量', labelEn: 'Filler Count', type: 'slider', min: 3, max: 10, step: 1 },
    { key: 'interphaseThickness', labelZh: '界面相厚度', labelEn: 'Interphase Shell', type: 'slider', min: 2, max: 8, step: 0.5, unit: 'pt' },
    { key: 'alignmentPct', labelZh: '取向有序度', labelEn: 'Alignment Order', type: 'slider', min: 0, max: 100, step: 5, unit: '%' },
    { key: 'strokeWidth', labelZh: '轮廓线粗', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11.5, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const count = Math.round(numParam(params, 'fillerCount', 6, 3, 10));
    const shell = numParam(params, 'interphaseThickness', 4.5, 2, 8);
    const alignPct = numParam(params, 'alignmentPct', 65, 0, 100) / 100;
    const sw = numParam(params, 'strokeWidth', 1.3, 0.7, 2.6);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '纳米复合材料界面增强机理',
      'Nanocomposite Interphase Network'
    );
    const elems: VectorElement[] = [...headerElements];

    const boxX = innerX + 6;
    const boxY = innerY + 2;
    const boxW = innerW - 12;
    const boxH = innerH - 20;

    // Matrix container
    elems.push({
      kind: 'rect',
      x: round2(boxX),
      y: round2(boxY),
      w: round2(boxW),
      h: round2(boxH),
      rx: 8,
      fill: palette.surfaceAlt,
      fillOpacity: 0.45,
      stroke: palette.cardBorder,
      strokeWidth: sw,
      objectName: 'Polymer Matrix',
    });

    const rand = seededRand(count * 97 + Math.round(alignPct * 100));
    const centers: Array<{ x: number; y: number; ang: number }> = [];
    const cols = Math.ceil(Math.sqrt(count * 1.4));
    const rows = Math.ceil(count / cols);

    for (let i = 0; i < count; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const jitterX = (rand() - 0.5) * (boxW / cols) * 0.35;
      const jitterY = (rand() - 0.5) * (boxH / rows) * 0.35;
      const px = boxX + ((c + 0.5) / cols) * boxW + jitterX;
      const py = boxY + ((r + 0.5) / rows) * boxH + jitterY;
      const ang = (rand() - 0.5) * 70 * (1 - alignPct);
      centers.push({
        x: clamp(px, boxX + 22, boxX + boxW - 22),
        y: clamp(py, boxY + 14, boxY + boxH - 14),
        ang: round2(ang),
      });
    }

    // Percolation links between nearby fillers
    for (let i = 0; i < centers.length - 1; i++) {
      elems.push({
        kind: 'line',
        x1: round2(centers[i].x),
        y1: round2(centers[i].y),
        x2: round2(centers[i + 1].x),
        y2: round2(centers[i + 1].y),
        stroke: palette.tertiary,
        strokeWidth: round2(sw * 0.8),
        dashArray: '3 2',
      });
    }

    const plateletW = clamp(boxW * 0.22, 24, 42);
    const plateletH = 5.5;
    centers.forEach((pt, idx) => {
      // Interphase halo
      elems.push({
        kind: 'rect',
        x: round2(pt.x - plateletW / 2 - shell),
        y: round2(pt.y - plateletH / 2 - shell),
        w: round2(plateletW + shell * 2),
        h: round2(plateletH + shell * 2),
        rx: round2((plateletH + shell * 2) / 2),
        fill: palette.secondary,
        fillOpacity: palette.isDark ? 0.28 : 0.2,
        stroke: palette.secondary,
        strokeWidth: 0.7,
        dashArray: '2 2',
        rotate: pt.ang,
        objectName: `Interphase ${idx + 1}`,
      });
      // Nanoplatelet core
      elems.push({
        kind: 'rect',
        x: round2(pt.x - plateletW / 2),
        y: round2(pt.y - plateletH / 2),
        w: round2(plateletW),
        h: round2(plateletH),
        rx: 2.5,
        fill: accentColor,
        stroke: palette.ink,
        strokeWidth: round2(sw * 0.7),
        rotate: pt.ang,
        objectName: `Nanoplatelet ${idx + 1}`,
      });
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(boxY + boxH + 3),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? '纳米片层 + 界面相 + 渗流网络' : 'Nanofiller + Interphase + Percolation',
      fontSize: clamp(fs * 0.9, 7, 10.5),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const POLYMER_PRIMITIVES: PrimitiveSpec[] = [
  semicrystallineLamellae,
  crystalUnitCell,
  tensileDogbone,
  copolymerChain,
  grapheneCnt,
  nanocompositeInterphase,
];
