import { PrimitiveBuildContext, PrimitiveSpec, VectorElement } from '../types/scene';
import {
  arcCommands,
  arrowParam,
  clamp,
  numParam,
  primitiveFrame,
  round2,
  smoothSplineCommands,
} from './mathHelpers';

export const xrdBragg: PrimitiveSpec = {
  id: 'xrd-bragg',
  track: 'characterization',
  nameZh: 'XRD 布拉格衍射光路原理图',
  nameEn: 'XRD Bragg Diffraction Optics',
  summaryZh: '严格按 θ-2θ 几何光路绘制入射 X 射线、晶面间距 d、光程差 2d·sinθ 与衍射探测方向。',
  summaryEn: 'Exact θ-2θ Bragg diffraction geometry showing crystal planes, path difference 2d·sinθ, and detector arc.',
  formulaNote: '2d·sinθ = nλ',
  defaultSize: { w: 265, h: 190 },
  defaultParams: {
    braggAngleDeg: 24,
    planeCount: 3,
    beamSpread: 16,
    strokeWidth: 1.4,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'braggAngleDeg', labelZh: '布拉格衍射角 θ', labelEn: 'Bragg Angle θ', type: 'slider', min: 14, max: 42, step: 2, unit: '°' },
    { key: 'planeCount', labelZh: '晶面层数', labelEn: 'Crystal Planes', type: 'slider', min: 2, max: 4, step: 1 },
    { key: 'beamSpread', labelZh: '双光束间距', labelEn: 'Beam Offset', type: 'slider', min: 10, max: 24, step: 2, unit: 'pt' },
    { key: 'strokeWidth', labelZh: '光路线条粗细', labelEn: 'Line Width', type: 'slider', min: 0.9, max: 2.5, step: 0.1, unit: 'pt' },
    { key: 'fontSize', labelZh: '公式字号', labelEn: 'Font Size', type: 'slider', min: 7.5, max: 12, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const thetaDeg = numParam(params, 'braggAngleDeg', 24, 14, 42);
    const planes = Math.round(numParam(params, 'planeCount', 3, 2, 4));
    const spread = numParam(params, 'beamSpread', 16, 10, 24);
    const sw = numParam(params, 'strokeWidth', 1.4, 0.8, 2.6);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      'XRD 布拉格衍射原理 (2d·sinθ = nλ)',
      'XRD Bragg Diffraction (2d·sinθ = nλ)'
    );
    const elems: VectorElement[] = [...headerElements];

    const theta = (thetaDeg * Math.PI) / 180;
    const planeStartX = innerX + 26;
    const planeEndX = innerX + innerW - 26;
    const topPlaneY = innerY + innerH * 0.52;
    const dSpace = clamp((innerH * 0.34) / Math.max(2, planes), 12, 22);

    // Draw atomic planes and lattice atoms
    const atomsPerPlane = 9;
    for (let p = 0; p < planes; p++) {
      const py = round2(topPlaneY + p * dSpace);
      elems.push({
        kind: 'line',
        x1: round2(planeStartX),
        y1: py,
        x2: round2(planeEndX),
        y2: py,
        stroke: palette.mutedInk,
        strokeWidth: 1,
        dashArray: p === 0 ? undefined : '4 2',
        objectName: `Crystal Plane ${p + 1}`,
      });
      for (let a = 0; a < atomsPerPlane; a++) {
        const ax = round2(planeStartX + 10 + (a / (atomsPerPlane - 1)) * (planeEndX - planeStartX - 20));
        elems.push({
          kind: 'ellipse',
          cx: ax,
          cy: py,
          rx: 3.3,
          ry: 3.3,
          fill: accentColor,
          stroke: palette.ink,
          strokeWidth: 0.6,
        });
      }
    }

    // Center scattering atom on plane 0 and plane 1
    const hitX1 = innerX + innerW * 0.5;
    const hitY1 = topPlaneY;
    const hitX2 = hitX1 + dSpace / Math.tan(theta) * 0.35; // visual alignment for second ray
    const hitY2 = topPlaneY + dSpace;
    const rayLen = clamp(innerW * 0.38, 52, 96);

    // Ray 1 incident & diffracted
    const inc1X = round2(hitX1 - rayLen * Math.cos(theta));
    const inc1Y = round2(hitY1 - rayLen * Math.sin(theta));
    const out1X = round2(hitX1 + rayLen * Math.cos(theta));
    const out1Y = round2(hitY1 - rayLen * Math.sin(theta));

    elems.push({
      kind: 'line',
      x1: inc1X,
      y1: inc1Y,
      x2: round2(hitX1),
      y2: round2(hitY1),
      stroke: palette.secondary,
      strokeWidth: sw,
      arrowEnd: 'triangle',
      objectName: 'Incident Ray 1',
    });
    elems.push({
      kind: 'line',
      x1: round2(hitX1),
      y1: round2(hitY1),
      x2: out1X,
      y2: out1Y,
      stroke: palette.tertiary,
      strokeWidth: sw,
      arrowEnd: 'triangle',
      objectName: 'Diffracted Ray 1',
    });

    // Ray 2 incident & diffracted offset by spread
    const dxShift = spread * 0.7;
    const inc2X = round2(hitX2 - rayLen * Math.cos(theta) - dxShift * 0.3);
    const inc2Y = round2(hitY2 - rayLen * Math.sin(theta));
    const out2X = round2(hitX2 + rayLen * Math.cos(theta) + dxShift * 0.3);
    const out2Y = round2(hitY2 - rayLen * Math.sin(theta));
    void dxShift;

    elems.push({
      kind: 'line',
      x1: inc2X,
      y1: inc2Y,
      x2: round2(hitX2),
      y2: round2(hitY2),
      stroke: palette.secondary,
      strokeWidth: round2(sw * 0.9),
      dashArray: '4 2',
      arrowEnd: 'triangle',
      objectName: 'Incident Ray 2',
    });
    elems.push({
      kind: 'line',
      x1: round2(hitX2),
      y1: round2(hitY2),
      x2: out2X,
      y2: out2Y,
      stroke: palette.tertiary,
      strokeWidth: round2(sw * 0.9),
      dashArray: '4 2',
      arrowEnd: 'triangle',
      objectName: 'Diffracted Ray 2',
    });

    // X-ray source box & detector badge
    elems.push({
      kind: 'rect',
      x: round2(inc1X - 18),
      y: round2(inc1Y - 12),
      w: 36,
      h: 15,
      rx: 3,
      fill: palette.secondary,
      fillOpacity: 0.16,
      stroke: palette.secondary,
      strokeWidth: 0.9,
    });
    elems.push({
      kind: 'text',
      x: round2(inc1X - 18),
      y: round2(inc1Y - 12),
      w: 36,
      h: 15,
      text: 'X-Ray',
      fontSize: clamp(fs * 0.85, 7, 10),
      fontWeight: 'bold',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });

    elems.push({
      kind: 'rect',
      x: round2(out1X - 22),
      y: round2(out1Y - 12),
      w: 44,
      h: 15,
      rx: 3,
      fill: palette.tertiary,
      fillOpacity: 0.16,
      stroke: palette.tertiary,
      strokeWidth: 0.9,
    });
    elems.push({
      kind: 'text',
      x: round2(out1X - 22),
      y: round2(out1Y - 12),
      w: 44,
      h: 15,
      text: lang === 'zh' ? '探测器' : 'Detector',
      fontSize: clamp(fs * 0.82, 7, 9.5),
      fontWeight: 'bold',
      color: palette.tertiary,
      align: 'center',
      valign: 'middle',
    });

    // Theta arc & d spacing label
    elems.push({
      kind: 'path',
      commands: arcCommands(hitX1, hitY1, 24, 24, -Math.PI, -Math.PI + theta),
      stroke: palette.highlight,
      strokeWidth: 1.2,
    });
    elems.push({
      kind: 'text',
      x: round2(hitX1 - 44),
      y: round2(hitY1 - 15),
      w: 22,
      h: 12,
      text: `θ=${thetaDeg}°`,
      fontSize: clamp(fs * 0.82, 7, 9.5),
      fontWeight: 'semibold',
      color: palette.highlight,
      align: 'right',
      valign: 'middle',
    });

    // d-spacing vertical indicator
    const dimX = planeStartX + 4;
    elems.push({
      kind: 'line',
      x1: dimX,
      y1: round2(topPlaneY),
      x2: dimX,
      y2: round2(topPlaneY + dSpace),
      stroke: palette.ink,
      strokeWidth: 1,
      arrowStart: 'open',
      arrowEnd: 'open',
    });
    elems.push({
      kind: 'text',
      x: round2(dimX - 18),
      y: round2(topPlaneY),
      w: 16,
      h: round2(dSpace),
      text: 'd',
      fontSize: fs,
      fontStyle: 'italic',
      fontWeight: 'bold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const universalTester: PrimitiveSpec = {
  id: 'universal-tester',
  track: 'characterization',
  nameZh: '万能拉伸试验机原理图',
  nameEn: 'Universal Tensile Testing Machine',
  summaryZh: '含刚性双立柱机架、移动横梁、高精度载荷传感器、上下气动夹头与实时拉伸试样。',
  summaryEn: 'Dual-column universal testing frame with moving crosshead, load cell, wedge grips, and specimen.',
  formulaNote: 'σ = F / A₀,  E = dσ / dε',
  defaultSize: { w: 220, h: 215 },
  defaultParams: {
    crossheadTravelPct: 55,
    columnWidthRatio: 72,
    loadArrows: 1,
    strokeWidth: 1.4,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'crossheadTravelPct', labelZh: '横梁拉伸位移', labelEn: 'Crosshead Travel', type: 'slider', min: 15, max: 85, step: 5, unit: '%' },
    { key: 'columnWidthRatio', labelZh: '机架跨距比例', labelEn: 'Frame Width', type: 'slider', min: 55, max: 92, step: 3, unit: '%' },
    { key: 'loadArrows', labelZh: '显示载荷矢量', labelEn: 'Force Arrows', type: 'slider', min: 0, max: 1, step: 1 },
    { key: 'strokeWidth', labelZh: '机架线宽', labelEn: 'Frame Stroke', type: 'slider', min: 0.9, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11.5, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const travel = numParam(params, 'crossheadTravelPct', 55, 15, 85) / 100;
    const spanRatio = numParam(params, 'columnWidthRatio', 72, 55, 92) / 100;
    const showArrows = numParam(params, 'loadArrows', 1, 0, 1) >= 0.5;
    const sw = numParam(params, 'strokeWidth', 1.4, 0.8, 2.8);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '万能材料试验机 (UTM)',
      'Universal Testing Machine'
    );
    const elems: VectorElement[] = [...headerElements];

    const frameW = innerW * spanRatio;
    const frameX = innerX + (innerW - frameW) / 2;
    const topY = innerY + 6;
    const baseH = 14;
    const baseY = innerY + innerH - baseH - 4;
    const colW = 10;
    const cx = frameX + frameW / 2;

    // Base & Top fixed beam
    elems.push({
      kind: 'rect',
      x: round2(frameX),
      y: round2(baseY),
      w: round2(frameW),
      h: baseH,
      rx: 2,
      fill: palette.surfaceAlt,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'UTM Base',
    });
    elems.push({
      kind: 'rect',
      x: round2(frameX),
      y: round2(topY),
      w: round2(frameW),
      h: 10,
      rx: 2,
      fill: palette.surfaceAlt,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'UTM Top Beam',
    });

    // Twin leadscrew columns
    elems.push({
      kind: 'rect',
      x: round2(frameX + 4),
      y: round2(topY + 10),
      w: colW,
      h: round2(baseY - topY - 10),
      fill: palette.cardBg,
      stroke: palette.mutedInk,
      strokeWidth: round2(sw * 0.85),
    });
    elems.push({
      kind: 'rect',
      x: round2(frameX + frameW - colW - 4),
      y: round2(topY + 10),
      w: colW,
      h: round2(baseY - topY - 10),
      fill: palette.cardBg,
      stroke: palette.mutedInk,
      strokeWidth: round2(sw * 0.85),
    });

    // Moving crosshead
    const usableH = baseY - topY - 46;
    const crossheadY = topY + 22 + (1 - travel) * usableH * 0.45;
    elems.push({
      kind: 'rect',
      x: round2(frameX + 2),
      y: round2(crossheadY),
      w: round2(frameW - 4),
      h: 12,
      rx: 2,
      fill: accentColor,
      fillOpacity: 0.25,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Moving Crosshead',
    });

    // Load cell & upper grip
    const loadCellY = crossheadY + 12;
    elems.push({
      kind: 'rect',
      x: round2(cx - 14),
      y: round2(loadCellY),
      w: 28,
      h: 12,
      rx: 2,
      fill: palette.highlight,
      fillOpacity: 0.3,
      stroke: palette.highlight,
      strokeWidth: 1,
    });
    const upperGripY = loadCellY + 12;
    const lowerGripY = baseY - 14;
    elems.push({
      kind: 'rect',
      x: round2(cx - 10),
      y: round2(upperGripY),
      w: 20,
      h: 14,
      fill: palette.mutedInk,
      stroke: palette.ink,
      strokeWidth: 0.9,
    });
    elems.push({
      kind: 'rect',
      x: round2(cx - 10),
      y: round2(lowerGripY),
      w: 20,
      h: 14,
      fill: palette.mutedInk,
      stroke: palette.ink,
      strokeWidth: 0.9,
    });

    // Specimen clamped between grips
    const specTop = upperGripY + 14;
    const specBot = lowerGripY;
    const neckW = clamp(6 - travel * 2.5, 2.5, 6);
    elems.push({
      kind: 'rect',
      x: round2(cx - neckW / 2),
      y: round2(specTop),
      w: round2(neckW),
      h: round2(Math.max(12, specBot - specTop)),
      fill: palette.secondary,
      stroke: palette.ink,
      strokeWidth: 0.8,
      objectName: 'Tensile Specimen',
    });

    if (showArrows) {
      elems.push({
        kind: 'line',
        x1: round2(cx + 22),
        y1: round2(crossheadY + 4),
        x2: round2(cx + 22),
        y2: round2(crossheadY - 16),
        stroke: palette.secondary,
        strokeWidth: round2(sw * 1.1),
        arrowEnd: 'triangle',
      });
      elems.push({
        kind: 'text',
        x: round2(cx + 26),
        y: round2(crossheadY - 16),
        w: 36,
        h: 14,
        text: 'F, ΔL',
        fontSize: clamp(fs * 0.9, 7.5, 10.5),
        fontWeight: 'bold',
        color: palette.secondary,
        align: 'left',
        valign: 'middle',
      });
    }

    elems.push({
      kind: 'text',
      x: round2(frameX),
      y: round2(baseY),
      w: round2(frameW),
      h: baseH,
      text: lang === 'zh' ? '载荷传感器 · 实时应力应变' : 'Load Cell · Stress-Strain',
      fontSize: clamp(fs * 0.82, 7, 9.5),
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const dscTgaFurnace: PrimitiveSpec = {
  id: 'dsc-tga-furnace',
  track: 'characterization',
  nameZh: 'DSC / TGA 炉膛与双坩埚原理图',
  nameEn: 'DSC / TGA Furnace & Dual Crucibles',
  summaryZh: '展示对称热流型盘、样品坩埚 (S) 与参比坩埚 (R)、电阻丝加热炉壁与吹扫气体 (N₂) 流道。',
  summaryEn: 'Symmetric heat-flux DSC/TGA cross-section with Sample (S) and Reference (R) pans, heating coils, and purge gas.',
  formulaNote: 'dH/dt = Cp·(dT/dt) + f(T,t)',
  defaultSize: { w: 235, h: 185 },
  defaultParams: {
    coilTurns: 5,
    furnaceHeatPct: 68,
    crucibleScale: 100,
    strokeWidth: 1.4,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'coilTurns', labelZh: '炉壁加热线圈匝数', labelEn: 'Heater Coils', type: 'slider', min: 3, max: 8, step: 1 },
    { key: 'furnaceHeatPct', labelZh: '炉膛加热热流强', labelEn: 'Thermal Flux', type: 'slider', min: 15, max: 100, step: 5, unit: '%' },
    { key: 'crucibleScale', labelZh: '双坩埚缩放', labelEn: 'Pan Scale', type: 'slider', min: 75, max: 120, step: 5, unit: '%' },
    { key: 'strokeWidth', labelZh: '结构线粗', labelEn: 'Stroke Width', type: 'slider', min: 0.9, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11.5, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const coils = Math.round(numParam(params, 'coilTurns', 5, 3, 8));
    const heat = numParam(params, 'furnaceHeatPct', 68, 15, 100) / 100;
    const panScale = numParam(params, 'crucibleScale', 100, 75, 120) / 100;
    const sw = numParam(params, 'strokeWidth', 1.4, 0.8, 2.6);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      'DSC / TGA 双坩埚热分析炉膛',
      'DSC / TGA Furnace & Pans'
    );
    const elems: VectorElement[] = [...headerElements];

    const fw = clamp(innerW * 0.72, 95, 165);
    const fh = clamp(innerH * 0.72, 74, 120);
    const fx = innerX + (innerW - fw) / 2;
    const fy = innerY + 12;

    // Furnace insulation shell
    elems.push({
      kind: 'rect',
      x: round2(fx),
      y: round2(fy),
      w: round2(fw),
      h: round2(fh),
      rx: 6,
      fill: palette.secondary,
      fillOpacity: round2(0.06 + heat * 0.14),
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Furnace Chamber',
    });

    // Heater coil dots along left and right furnace walls
    for (let i = 0; i < coils; i++) {
      const cy = round2(fy + 12 + ((i + 0.5) / coils) * (fh - 24));
      [fx + 7, fx + fw - 7].forEach((cx) => {
        elems.push({
          kind: 'ellipse',
          cx: round2(cx),
          cy,
          rx: 3.2,
          ry: 3.2,
          fill: palette.secondary,
          fillOpacity: round2(0.45 + heat * 0.55),
          stroke: palette.ink,
          strokeWidth: 0.7,
        });
      });
    }

    // Constantan heat-flux disk
    const diskY = fy + fh * 0.66;
    const diskW = fw - 30;
    const diskX = fx + 15;
    elems.push({
      kind: 'rect',
      x: round2(diskX),
      y: round2(diskY),
      w: round2(diskW),
      h: 7,
      rx: 2,
      fill: accentColor,
      fillOpacity: 0.35,
      stroke: accentColor,
      strokeWidth: 1,
    });

    // Sample (S) and Reference (R) crucibles
    const panW = clamp(24 * panScale, 16, 30);
    const panH = clamp(15 * panScale, 11, 20);
    const sX = fx + fw * 0.33 - panW / 2;
    const rX = fx + fw * 0.67 - panW / 2;
    const panY = diskY - panH;

    // Sample pan + polymer sample pellet
    elems.push({
      kind: 'rect',
      x: round2(sX),
      y: round2(panY),
      w: round2(panW),
      h: round2(panH),
      rx: 2,
      fill: palette.cardBg,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Sample Pan S',
    });
    elems.push({
      kind: 'rect',
      x: round2(sX + 3),
      y: round2(panY + panH - 5),
      w: round2(panW - 6),
      h: 3.5,
      rx: 1,
      fill: accentColor,
    });
    elems.push({
      kind: 'text',
      x: round2(sX),
      y: round2(panY - 13),
      w: round2(panW),
      h: 12,
      text: 'S',
      fontSize: fs,
      fontWeight: 'bold',
      color: accentColor,
      align: 'center',
      valign: 'middle',
    });

    // Reference pan
    elems.push({
      kind: 'rect',
      x: round2(rX),
      y: round2(panY),
      w: round2(panW),
      h: round2(panH),
      rx: 2,
      fill: palette.cardBg,
      stroke: palette.tertiary,
      strokeWidth: sw,
      objectName: 'Reference Pan R',
    });
    elems.push({
      kind: 'text',
      x: round2(rX),
      y: round2(panY - 13),
      w: round2(panW),
      h: 12,
      text: 'R',
      fontSize: fs,
      fontWeight: 'bold',
      color: palette.tertiary,
      align: 'center',
      valign: 'middle',
    });

    // Thermocouple ΔT wires
    const tcY = diskY + 7;
    elems.push({
      kind: 'line',
      x1: round2(sX + panW / 2),
      y1: round2(tcY),
      x2: round2(sX + panW / 2),
      y2: round2(fy + fh + 6),
      stroke: accentColor,
      strokeWidth: 1.1,
    });
    elems.push({
      kind: 'line',
      x1: round2(rX + panW / 2),
      y1: round2(tcY),
      x2: round2(rX + panW / 2),
      y2: round2(fy + fh + 6),
      stroke: palette.tertiary,
      strokeWidth: 1.1,
    });
    elems.push({
      kind: 'text',
      x: round2(fx),
      y: round2(fy + fh + 4),
      w: round2(fw),
      h: 14,
      text: lang === 'zh' ? 'ΔT 热流差信号 · N₂ 吹扫气' : 'ΔT Heat Flux · N₂ Purge',
      fontSize: clamp(fs * 0.85, 7, 10),
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Purge gas inlet arrow
    elems.push({
      kind: 'line',
      x1: round2(fx - 16),
      y1: round2(fy + 16),
      x2: round2(fx + 2),
      y2: round2(fy + 16),
      stroke: palette.primary,
      strokeWidth: 1.2,
      arrowEnd: 'triangle',
    });
    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(fy + 2),
      w: round2(fx - innerX),
      h: 12,
      text: 'N₂',
      fontSize: clamp(fs * 0.85, 7, 9.5),
      color: palette.primary,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const electrospinningNozzle: PrimitiveSpec = {
  id: 'electrospinning-nozzle',
  track: 'characterization',
  nameZh: '静电纺丝 / 3D 打印挤出头原理图',
  nameEn: 'Electrospinning Taylor Cone & Jet',
  summaryZh: '精确拟合高压电场下的泰勒锥（Taylor Cone）液滴轮廓与鞭动螺旋纳米纤维射流路径。',
  summaryEn: 'Taylor cone meniscus with high-voltage electric field and mathematical whipping helical nanofiber jet.',
  formulaNote: 'Vc² ∝ γ·H² / L²',
  defaultSize: { w: 255, h: 185 },
  defaultParams: {
    voltageKv: 18,
    whipAmplitude: 18,
    nozzleDistance: 55,
    strokeWidth: 1.4,
    fontSize: 9,
  },
  paramDefs: [
    { key: 'voltageKv', labelZh: '高压电场强度', labelEn: 'Voltage (kV)', type: 'slider', min: 6, max: 30, step: 2, unit: 'kV' },
    { key: 'whipAmplitude', labelZh: '射流鞭动幅度', labelEn: 'Whipping Amplitude', type: 'slider', min: 4, max: 32, step: 2, unit: 'pt' },
    { key: 'nozzleDistance', labelZh: '接收极距', labelEn: 'Collector Gap', type: 'slider', min: 35, max: 75, step: 5, unit: '%' },
    { key: 'strokeWidth', labelZh: '射流线宽', labelEn: 'Jet Width', type: 'slider', min: 0.8, max: 2.4, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11.5, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const kv = numParam(params, 'voltageKv', 18, 6, 30);
    const amp = numParam(params, 'whipAmplitude', 18, 4, 32);
    const gapPct = numParam(params, 'nozzleDistance', 55, 35, 75) / 100;
    const sw = numParam(params, 'strokeWidth', 1.4, 0.7, 2.5);
    const fs = numParam(params, 'fontSize', 9, 7, 12);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '高压静电纺丝纳米纤维射流',
      'Electrospinning Taylor Cone Jet'
    );
    const elems: VectorElement[] = [...headerElements];

    const midY = innerY + innerH * 0.48;
    const syringeX = innerX + 10;
    const syringeW = 36;
    const needleW = 14;
    const tipX = syringeX + syringeW + needleW;
    const collectorX = tipX + Math.max(60, (innerW - syringeW - needleW - 34) * gapPct);

    // Syringe barrel & polymer solution
    elems.push({
      kind: 'rect',
      x: round2(syringeX),
      y: round2(midY - 14),
      w: syringeW,
      h: 28,
      rx: 3,
      fill: accentColor,
      fillOpacity: 0.16,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Syringe Barrel',
    });
    // Needle
    elems.push({
      kind: 'rect',
      x: round2(syringeX + syringeW),
      y: round2(midY - 3),
      w: needleW,
      h: 6,
      fill: palette.mutedInk,
      stroke: palette.ink,
      strokeWidth: 0.9,
    });

    // Taylor cone triangle/cone
    const coneTipX = tipX + 11;
    elems.push({
      kind: 'polygon',
      points: [
        { x: round2(tipX), y: round2(midY - 4) },
        { x: round2(coneTipX), y: round2(midY) },
        { x: round2(tipX), y: round2(midY + 4) },
      ],
      closed: true,
      fill: accentColor,
      stroke: accentColor,
      strokeWidth: 0.8,
      objectName: 'Taylor Cone',
    });

    // Whipping instability nanofiber spline
    const jetPts: Array<{ x: number; y: number }> = [];
    const steps = 26;
    const stableLen = (collectorX - coneTipX) * 0.25;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const jx = coneTipX + t * (collectorX - coneTipX);
      const env = jx < coneTipX + stableLen ? 0 : Math.pow((jx - (coneTipX + stableLen)) / Math.max(1, collectorX - coneTipX - stableLen), 1.15);
      const jy = midY + Math.sin(t * Math.PI * 7) * amp * env;
      jetPts.push({ x: round2(jx), y: round2(clamp(jy, innerY + 6, innerY + innerH - 22)) });
    }
    elems.push({
      kind: 'path',
      commands: smoothSplineCommands(jetPts, 0.5),
      stroke: accentColor,
      strokeWidth: round2(sw * 0.95),
      objectName: 'Whipping Polymer Jet',
    });

    // Grounded collector plate + nanofiber mat
    elems.push({
      kind: 'rect',
      x: round2(collectorX),
      y: round2(innerY + 8),
      w: 10,
      h: round2(innerH - 30),
      rx: 2,
      fill: palette.surfaceAlt,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Grounded Collector',
    });
    // High voltage badge & ground symbol
    elems.push({
      kind: 'text',
      x: round2(syringeX),
      y: round2(midY + 18),
      w: 58,
      h: 15,
      text: `+${kv} kV`,
      fontSize: fs,
      fontWeight: 'bold',
      color: palette.secondary,
      align: 'center',
      valign: 'middle',
    });
    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? '泰勒锥 → 鞭动拉伸 → 接地接收极' : 'Taylor Cone → Whipping Jet → Collector',
      fontSize: clamp(fs * 0.86, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const confocalRaman: PrimitiveSpec = {
  id: 'confocal-raman',
  track: 'characterization',
  nameZh: '共聚焦拉曼光谱光路图',
  nameEn: 'Confocal Raman Optical Path',
  summaryZh: '展示激发激光器、二向色分束镜、显微物镜聚焦样品及光栅色散 CCD 光路。',
  summaryEn: 'Confocal Raman optical bench with excitation laser, dichroic mirror, microscope objective, and grating.',
  formulaNote: 'Δν = 1/λ₀ − 1/λₛ',
  defaultSize: { w: 245, h: 185 },
  defaultParams: {
    focalAperture: 60,
    gratingDispersion: 18,
    beamWidth: 1.5,
    fontSize: 8.5,
    arrowStyle: 'stealth',
  },
  paramDefs: [
    { key: 'focalAperture', labelZh: '物镜数值孔径', labelEn: 'Objective NA', type: 'slider', min: 35, max: 85, step: 5, unit: '%' },
    { key: 'gratingDispersion', labelZh: '光栅色散角', labelEn: 'Grating Dispersion', type: 'slider', min: 8, max: 28, step: 2, unit: '°' },
    { key: 'beamWidth', labelZh: '激光束线宽', labelEn: 'Beam Width', type: 'slider', min: 0.9, max: 2.5, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '元件字号', labelEn: 'Label Size', type: 'slider', min: 7, max: 11, step: 0.5, unit: 'pt' },
    {
      key: 'arrowStyle',
      labelZh: '光路箭头风格',
      labelEn: 'Arrow Style',
      type: 'select',
      options: [
        { value: 'stealth', labelZh: '燕尾箭头', labelEn: 'Stealth' },
        { value: 'triangle', labelZh: '实心三角', labelEn: 'Triangle' },
        { value: 'open', labelZh: '开放箭头', labelEn: 'Open' },
      ],
    },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const na = numParam(params, 'focalAperture', 60, 35, 85) / 100;
    const disp = numParam(params, 'gratingDispersion', 18, 8, 28);
    const bw = numParam(params, 'beamWidth', 1.5, 0.8, 2.6);
    const fs = numParam(params, 'fontSize', 8.5, 7, 11);
    const arrow = arrowParam(params, 'stealth');

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '共聚焦拉曼光谱仪光路',
      'Confocal Raman Spectrometer'
    );
    const elems: VectorElement[] = [...headerElements];

    const laserX = innerX + 8;
    const mirrorX = innerX + innerW * 0.42;
    const mirrorY = innerY + innerH * 0.34;
    const sampleY = innerY + innerH * 0.84;
    const ccdX = innerX + innerW - 14;

    // Laser box
    elems.push({
      kind: 'rect',
      x: round2(laserX),
      y: round2(mirrorY - 10),
      w: 44,
      h: 20,
      rx: 3,
      fill: palette.tertiary,
      fillOpacity: 0.2,
      stroke: palette.tertiary,
      strokeWidth: 1.2,
    });
    elems.push({
      kind: 'text',
      x: round2(laserX),
      y: round2(mirrorY - 10),
      w: 44,
      h: 20,
      text: '532 nm',
      fontSize: fs,
      fontWeight: 'bold',
      color: palette.tertiary,
      align: 'center',
      valign: 'middle',
    });

    // Excitation beam laser -> dichroic -> objective -> sample
    elems.push({
      kind: 'line',
      x1: round2(laserX + 44),
      y1: round2(mirrorY),
      x2: round2(mirrorX),
      y2: round2(mirrorY),
      stroke: palette.tertiary,
      strokeWidth: bw,
      arrowEnd: arrow,
    });
    elems.push({
      kind: 'line',
      x1: round2(mirrorX),
      y1: round2(mirrorY),
      x2: round2(mirrorX),
      y2: round2(sampleY - 8),
      stroke: palette.tertiary,
      strokeWidth: bw,
    });

    // Dichroic mirror 45 deg
    elems.push({
      kind: 'line',
      x1: round2(mirrorX - 11),
      y1: round2(mirrorY - 11),
      x2: round2(mirrorX + 11),
      y2: round2(mirrorY + 11),
      stroke: palette.ink,
      strokeWidth: 2,
    });

    // Objective lens + focused cone
    const lensY = mirrorY + (sampleY - mirrorY) * 0.45;
    const lensW = 14 + na * 14;
    elems.push({
      kind: 'ellipse',
      cx: round2(mirrorX),
      cy: round2(lensY),
      rx: round2(lensW / 2),
      ry: 5,
      fill: accentColor,
      fillOpacity: 0.28,
      stroke: accentColor,
      strokeWidth: 1.1,
    });
    elems.push({
      kind: 'polygon',
      points: [
        { x: round2(mirrorX - lensW * 0.42), y: round2(lensY + 4) },
        { x: round2(mirrorX + lensW * 0.42), y: round2(lensY + 4) },
        { x: round2(mirrorX), y: round2(sampleY - 5) },
      ],
      closed: true,
      fill: palette.tertiary,
      fillOpacity: 0.16,
      stroke: palette.tertiary,
      strokeWidth: 0.8,
    });

    // Sample stage
    elems.push({
      kind: 'rect',
      x: round2(mirrorX - 24),
      y: round2(sampleY - 5),
      w: 48,
      h: 12,
      rx: 2,
      fill: palette.surfaceAlt,
      stroke: palette.ink,
      strokeWidth: 1.1,
    });
    elems.push({
      kind: 'text',
      x: round2(mirrorX - 24),
      y: round2(sampleY + 7),
      w: 48,
      h: 12,
      text: lang === 'zh' ? '样品台' : 'Sample',
      fontSize: clamp(fs * 0.88, 7, 9.5),
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Scattered Raman beam up -> grating -> dispersed to CCD
    const gratingX = mirrorX + (ccdX - mirrorX) * 0.52;
    const topY = innerY + 10;
    elems.push({
      kind: 'line',
      x1: round2(mirrorX + 2),
      y1: round2(mirrorY),
      x2: round2(mirrorX + 2),
      y2: round2(topY + 10),
      stroke: palette.secondary,
      strokeWidth: bw,
      arrowEnd: arrow,
    });
    elems.push({
      kind: 'line',
      x1: round2(mirrorX + 2),
      y1: round2(topY + 10),
      x2: round2(gratingX),
      y2: round2(topY + 10),
      stroke: palette.secondary,
      strokeWidth: bw,
      arrowEnd: arrow,
    });
    // Grating bar
    elems.push({
      kind: 'rect',
      x: round2(gratingX - 3),
      y: round2(topY + 2),
      w: 6,
      h: 18,
      fill: accentColor,
      stroke: palette.ink,
      strokeWidth: 0.9,
    });
    // Dispersed spectrum fan to CCD
    const spreadY = Math.tan((disp * Math.PI) / 180) * (ccdX - gratingX) * 0.65;
    [palette.primary, palette.secondary, palette.highlight].forEach((col, i) => {
      const dy = (i - 1) * spreadY * 0.55;
      elems.push({
        kind: 'line',
        x1: round2(gratingX + 3),
        y1: round2(topY + 10),
        x2: round2(ccdX - 10),
        y2: round2(clamp(topY + 18 + dy, innerY + 4, sampleY - 12)),
        stroke: col,
        strokeWidth: round2(bw * 0.9),
      });
    });
    elems.push({
      kind: 'rect',
      x: round2(ccdX - 10),
      y: round2(topY + 4),
      w: 12,
      h: 34,
      rx: 2,
      fill: palette.ink,
      fillOpacity: 0.14,
      stroke: palette.ink,
      strokeWidth: 1.1,
    });
    elems.push({
      kind: 'text',
      x: round2(ccdX - 24),
      y: round2(topY + 40),
      w: 32,
      h: 12,
      text: 'CCD',
      fontSize: clamp(fs * 0.88, 7, 9.5),
      fontWeight: 'bold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const CHARACTERIZATION_PRIMITIVES: PrimitiveSpec[] = [
  xrdBragg,
  universalTester,
  dscTgaFurnace,
  electrospinningNozzle,
  confocalRaman,
];
