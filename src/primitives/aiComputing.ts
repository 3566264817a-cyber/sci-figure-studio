import { PrimitiveBuildContext, PrimitiveSpec, VectorElement } from '../types/scene';
import {
  arrowParam,
  clamp,
  numParam,
  primitiveFrame,
  round2,
  smoothSplineCommands,
} from './mathHelpers';

export const transformerMha: PrimitiveSpec = {
  id: 'transformer-mha',
  track: 'ai',
  nameZh: 'Transformer 多头注意力架构图',
  nameEn: 'Transformer Multi-Head Attention',
  summaryZh: '精确绘制 Q/K/V 线性映射、多头并行 Scaled Dot-Product Attention、Add & Norm 残差跳连与 FFN 层。',
  summaryEn: 'Multi-Head Attention block with Q/K/V projections, h parallel attention heads, residual Add & Norm, and FFN.',
  formulaNote: 'Attn(Q,K,V) = softmax(QKᵀ/√dk)V',
  defaultSize: { w: 245, h: 215 },
  defaultParams: {
    numHeads: 4,
    layerDepth: 2,
    residualOpacity: 85,
    strokeWidth: 1.3,
    fontSize: 8.5,
  },
  paramDefs: [
    { key: 'numHeads', labelZh: '注意力头数 h', labelEn: 'Attention Heads', type: 'slider', min: 2, max: 6, step: 1 },
    { key: 'layerDepth', labelZh: '残差规范层数', labelEn: 'Block Stages', type: 'slider', min: 1, max: 2, step: 1 },
    { key: 'residualOpacity', labelZh: '残差跳连清晰度', labelEn: 'Residual Contrast', type: 'slider', min: 30, max: 100, step: 10, unit: '%' },
    { key: 'strokeWidth', labelZh: '连线粗细', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.3, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '模块字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const heads = Math.round(numParam(params, 'numHeads', 4, 2, 6));
    const stages = Math.round(numParam(params, 'layerDepth', 2, 1, 2));
    const resOp = numParam(params, 'residualOpacity', 85, 30, 100) / 100;
    const sw = numParam(params, 'strokeWidth', 1.3, 0.7, 2.5);
    const fs = numParam(params, 'fontSize', 8.5, 7, 11.5);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      `Transformer 多头注意力 (h=${heads})`,
      `Transformer MHA (h=${heads})`
    );
    const elems: VectorElement[] = [...headerElements];

    const colW = clamp(innerW * 0.68, 120, 185);
    const colX = innerX + (innerW - colW) * 0.54;
    const cx = colX + colW * 0.5;

    // Input embedding & positional sin wave at bottom
    const inputY = innerY + innerH - 22;
    elems.push({
      kind: 'rect',
      x: round2(colX),
      y: round2(inputY),
      w: round2(colW),
      h: 20,
      rx: 4,
      fill: palette.surfaceAlt,
      stroke: palette.ink,
      strokeWidth: sw,
      objectName: 'Input Embedding',
    });
    elems.push({
      kind: 'text',
      x: round2(colX),
      y: round2(inputY),
      w: round2(colW),
      h: 20,
      text: lang === 'zh' ? '输入嵌入 + 位置编码 (PE)' : 'Input Embed + PE',
      fontSize: clamp(fs * 0.9, 7, 10),
      fontWeight: 'semibold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Q K V split box
    const qkvY = inputY - 30;
    const qkvW = (colW - 12) / 3;
    ['Q', 'K', 'V'].forEach((lbl, idx) => {
      const bx = colX + idx * (qkvW + 6);
      const col = idx === 0 ? accentColor : idx === 1 ? palette.secondary : palette.tertiary;
      elems.push({
        kind: 'line',
        x1: round2(cx),
        y1: round2(inputY),
        x2: round2(bx + qkvW / 2),
        y2: round2(qkvY + 16),
        stroke: palette.mutedInk,
        strokeWidth: 1,
        arrowEnd: 'triangle',
      });
      elems.push({
        kind: 'rect',
        x: round2(bx),
        y: round2(qkvY),
        w: round2(qkvW),
        h: 16,
        rx: 3,
        fill: col,
        fillOpacity: 0.2,
        stroke: col,
        strokeWidth: sw,
      });
      elems.push({
        kind: 'text',
        x: round2(bx),
        y: round2(qkvY),
        w: round2(qkvW),
        h: 16,
        text: lbl,
        fontSize: fs,
        fontWeight: 'bold',
        color: col,
        align: 'center',
        valign: 'middle',
      });
    });

    // Multi-Head Attention parallel heads
    const mhaY = stages === 2 ? innerY + innerH * 0.37 : innerY + 12;
    const mhaH = 34;
    elems.push({
      kind: 'rect',
      x: round2(colX),
      y: round2(mhaY),
      w: round2(colW),
      h: mhaH,
      rx: 5,
      fill: accentColor,
      fillOpacity: 0.14,
      stroke: accentColor,
      strokeWidth: sw,
      objectName: 'Multi-Head Attention',
    });

    const headGap = 4;
    const headW = (colW - 12 - headGap * (heads - 1)) / heads;
    for (let hIdx = 0; hIdx < heads; hIdx++) {
      const hx = colX + 6 + hIdx * (headW + headGap);
      elems.push({
        kind: 'rect',
        x: round2(hx),
        y: round2(mhaY + 14),
        w: round2(headW),
        h: 15,
        rx: 2,
        fill: accentColor,
        fillOpacity: 0.28,
        stroke: accentColor,
        strokeWidth: 0.8,
      });
      elems.push({
        kind: 'text',
        x: round2(hx),
        y: round2(mhaY + 14),
        w: round2(headW),
        h: 15,
        text: `H${hIdx + 1}`,
        fontSize: clamp(fs * 0.78, 6.5, 9),
        fontWeight: 'bold',
        color: palette.ink,
        align: 'center',
        valign: 'middle',
      });
    }
    elems.push({
      kind: 'text',
      x: round2(colX),
      y: round2(mhaY + 1),
      w: round2(colW),
      h: 13,
      text: lang === 'zh' ? '多头注意力 (Scaled Dot-Product)' : 'Multi-Head Attention',
      fontSize: clamp(fs * 0.84, 7, 9.5),
      fontWeight: 'semibold',
      color: accentColor,
      align: 'center',
      valign: 'middle',
    });

    // Arrows QKV -> MHA
    for (let i = 0; i < 3; i++) {
      const bx = colX + i * (qkvW + 6) + qkvW / 2;
      elems.push({
        kind: 'line',
        x1: round2(bx),
        y1: round2(qkvY),
        x2: round2(bx),
        y2: round2(mhaY + mhaH),
        stroke: palette.mutedInk,
        strokeWidth: 1,
        arrowEnd: 'triangle',
      });
    }

    // Add & Norm 1 + FFN (if stages === 2)
    const norm1Y = mhaY - 24;
    elems.push({
      kind: 'line',
      x1: round2(cx),
      y1: round2(mhaY),
      x2: round2(cx),
      y2: round2(norm1Y + 16),
      stroke: palette.ink,
      strokeWidth: 1.1,
      arrowEnd: 'triangle',
    });
    elems.push({
      kind: 'rect',
      x: round2(colX),
      y: round2(norm1Y),
      w: round2(colW),
      h: 16,
      rx: 3,
      fill: palette.highlight,
      fillOpacity: 0.22,
      stroke: palette.highlight,
      strokeWidth: sw,
    });
    elems.push({
      kind: 'text',
      x: round2(colX),
      y: round2(norm1Y),
      w: round2(colW),
      h: 16,
      text: 'Add & LayerNorm',
      fontSize: clamp(fs * 0.85, 7, 9.5),
      fontWeight: 'bold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Residual skip connection arc on the left
    const resX = colX - 16;
    elems.push({
      kind: 'path',
      commands: smoothSplineCommands([
        { x: round2(colX), y: round2(inputY - 6) },
        { x: round2(resX), y: round2((inputY + norm1Y) * 0.5) },
        { x: round2(colX), y: round2(norm1Y + 8) },
      ]),
      stroke: palette.secondary,
      strokeWidth: round2(sw * resOp),
      dashArray: '3 2',
      objectName: 'Residual Skip 1',
    });

    if (stages >= 2) {
      const ffnY = norm1Y - 26;
      elems.push({
        kind: 'line',
        x1: round2(cx),
        y1: round2(norm1Y),
        x2: round2(cx),
        y2: round2(ffnY + 18),
        stroke: palette.ink,
        strokeWidth: 1.1,
        arrowEnd: 'triangle',
      });
      elems.push({
        kind: 'rect',
        x: round2(colX),
        y: round2(ffnY),
        w: round2(colW),
        h: 18,
        rx: 4,
        fill: palette.tertiary,
        fillOpacity: 0.2,
        stroke: palette.tertiary,
        strokeWidth: sw,
      });
      elems.push({
        kind: 'text',
        x: round2(colX),
        y: round2(ffnY),
        w: round2(colW),
        h: 18,
        text: lang === 'zh' ? '前馈网络 (FFN · GELU)' : 'Feed-Forward (FFN)',
        fontSize: clamp(fs * 0.85, 7, 9.5),
        fontWeight: 'semibold',
        color: palette.tertiary,
        align: 'center',
        valign: 'middle',
      });
    }

    return elems;
  },
};

export const swarmTopology: PrimitiveSpec = {
  id: 'swarm-topology',
  track: 'ai',
  nameZh: '多智能体 Swarm 协作拓扑图',
  nameEn: 'Multi-Agent Swarm Topology',
  summaryZh: '呈现协调核心节点、并发专业工人（Planner / Builder / Reviewer / Verifier）与共享消息总线通信拓扑。',
  summaryEn: 'Multi-agent swarm hub-and-mesh topology with coordinator, parallel specialist workers, and shared message board.',
  formulaNote: 'G = (V_agents, E_handoff)',
  defaultSize: { w: 235, h: 190 },
  defaultParams: {
    workerCount: 5,
    meshDensityPct: 60,
    nodeRadius: 15,
    strokeWidth: 1.3,
    arrowStyle: 'stealth',
  },
  paramDefs: [
    { key: 'workerCount', labelZh: '智能体节点数', labelEn: 'Agent Count', type: 'slider', min: 3, max: 7, step: 1 },
    { key: 'meshDensityPct', labelZh: 'Peer 协作连边率', labelEn: 'Mesh Links %', type: 'slider', min: 0, max: 100, step: 20, unit: '%' },
    { key: 'nodeRadius', labelZh: '节点半径', labelEn: 'Node Radius', type: 'slider', min: 11, max: 19, step: 1, unit: 'pt' },
    { key: 'strokeWidth', labelZh: '边线粗细', labelEn: 'Edge Width', type: 'slider', min: 0.8, max: 2.3, step: 0.2, unit: 'pt' },
    {
      key: 'arrowStyle',
      labelZh: '通信箭头风格',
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
    const workers = Math.round(numParam(params, 'workerCount', 5, 3, 7));
    const meshPct = numParam(params, 'meshDensityPct', 60, 0, 100) / 100;
    const rNode = numParam(params, 'nodeRadius', 15, 11, 19);
    const sw = numParam(params, 'strokeWidth', 1.3, 0.7, 2.5);
    const arrow = arrowParam(params, 'stealth');

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '多智能体 Swarm 协作拓扑',
      'Multi-Agent Swarm Topology'
    );
    const elems: VectorElement[] = [...headerElements];

    const cx = innerX + innerW * 0.5;
    const cy = innerY + (innerH - 14) * 0.5;
    const orbitR = clamp(Math.min(innerW, innerH - 18) * 0.36, 36, 62);
    const rolesZh = ['规划', '编码', '验证', '检索', '评审', '制图', '发布'];
    const rolesEn = ['Plan', 'Build', 'Verify', 'RAG', 'Review', 'Plot', 'Ship'];

    const workerPts = Array.from({ length: workers }, (_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / workers;
      return {
        x: round2(cx + orbitR * Math.cos(ang)),
        y: round2(cy + orbitR * Math.sin(ang)),
        ang,
        label: lang === 'zh' ? rolesZh[i % rolesZh.length] : rolesEn[i % rolesEn.length],
      };
    });

    // Peer-to-peer mesh ring edges
    if (meshPct > 0.1) {
      const stepSkip = meshPct > 0.7 ? 1 : 1;
      for (let i = 0; i < workers; i++) {
        if ((i / workers) > meshPct && i > 0) continue;
        const a = workerPts[i];
        const b = workerPts[(i + stepSkip) % workers];
        elems.push({
          kind: 'line',
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: palette.tertiary,
          strokeWidth: round2(sw * 0.85),
          dashArray: '3 2',
          arrowEnd: arrow,
        });
      }
    }

    // Hub edges from Coordinator to each worker
    workerPts.forEach((wp) => {
      const dx = wp.x - cx;
      const dy = wp.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      elems.push({
        kind: 'line',
        x1: round2(cx + ux * (rNode + 2)),
        y1: round2(cy + uy * (rNode + 2)),
        x2: round2(wp.x - ux * (rNode * 0.82 + 2)),
        y2: round2(wp.y - uy * (rNode * 0.82 + 2)),
        stroke: accentColor,
        strokeWidth: sw,
        arrowStart: arrow,
        arrowEnd: arrow,
      });
    });

    // Central Coordinator Hub
    elems.push({
      kind: 'ellipse',
      cx: round2(cx),
      cy: round2(cy),
      rx: round2(rNode + 2),
      ry: round2(rNode + 2),
      fill: accentColor,
      fillOpacity: 0.28,
      stroke: accentColor,
      strokeWidth: round2(sw * 1.15),
      objectName: 'Coordinator Hub',
    });
    elems.push({
      kind: 'text',
      x: round2(cx - rNode - 2),
      y: round2(cy - 10),
      w: round2((rNode + 2) * 2),
      h: 20,
      text: lang === 'zh' ? '协调器' : 'Coord',
      fontSize: 8,
      fontWeight: 'bold',
      color: palette.ink,
      align: 'center',
      valign: 'middle',
    });

    // Worker agent nodes
    const wR = round2(rNode * 0.82);
    workerPts.forEach((wp, idx) => {
      const col = idx % 2 === 0 ? palette.secondary : palette.tertiary;
      elems.push({
        kind: 'ellipse',
        cx: wp.x,
        cy: wp.y,
        rx: wR,
        ry: wR,
        fill: palette.cardBg,
        stroke: col,
        strokeWidth: sw,
        objectName: `Worker ${wp.label}`,
      });
      elems.push({
        kind: 'text',
        x: round2(wp.x - wR),
        y: round2(wp.y - 8),
        w: round2(wR * 2),
        h: 16,
        text: wp.label,
        fontSize: 7.8,
        fontWeight: 'semibold',
        color: col,
        align: 'center',
        valign: 'middle',
      });
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? `共享消息板总线 · ${workers} 协同子代理` : `Shared Message Bus · ${workers} Agents`,
      fontSize: 8,
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const encoderDecoderFlow: PrimitiveSpec = {
  id: 'encoder-decoder-flow',
  track: 'ai',
  nameZh: '编码器-解码器数据流架构',
  nameEn: 'Encoder-Decoder Cross-Flow',
  summaryZh: '对称收缩编码塔、隐空间瓶颈表征向量 z、跨层跳跃连接与逐级展开解码重构流。',
  summaryEn: 'Contracting encoder pyramid, latent bottleneck tensor z, skip-connection bridges, and expanding decoder flow.',
  formulaNote: 'z = Enc(x),  x̂ = Dec(z)',
  defaultSize: { w: 265, h: 170 },
  defaultParams: {
    stageCount: 3,
    latentDims: 64,
    skipConnections: 1,
    strokeWidth: 1.3,
    fontSize: 8.5,
  },
  paramDefs: [
    { key: 'stageCount', labelZh: '编解码层级数', labelEn: 'Stage Count', type: 'slider', min: 2, max: 4, step: 1 },
    { key: 'latentDims', labelZh: '隐空间维度 z', labelEn: 'Latent Dim z', type: 'slider', min: 16, max: 256, step: 16 },
    { key: 'skipConnections', labelZh: '跨层跳跃连接', labelEn: 'Skip Bridges', type: 'slider', min: 0, max: 1, step: 1 },
    { key: 'strokeWidth', labelZh: '线条粗细', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.3, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '标注字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const stages = Math.round(numParam(params, 'stageCount', 3, 2, 4));
    const zDim = Math.round(numParam(params, 'latentDims', 64, 16, 256));
    const hasSkip = numParam(params, 'skipConnections', 1, 0, 1) >= 0.5;
    const sw = numParam(params, 'strokeWidth', 1.3, 0.7, 2.4);
    const fs = numParam(params, 'fontSize', 8.5, 7, 11.5);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '编码器-解码器表征数据流',
      'Encoder-Decoder Latent Dataflow'
    );
    const elems: VectorElement[] = [...headerElements];

    const cy = innerY + (innerH - 14) * 0.54;
    const totalCols = stages * 2 + 1;
    const gap = clamp(innerW * 0.04, 6, 12);
    const colW = (innerW - 16 - gap * (totalCols - 1)) / totalCols;
    const maxH = innerH * 0.7;
    const minH = Math.max(20, maxH * 0.32);

    const rects: Array<{ x: number; y: number; w: number; h: number; role: 'enc' | 'z' | 'dec' }> = [];
    for (let i = 0; i < totalCols; i++) {
      const distFromMid = Math.abs(i - stages);
      const t = distFromMid / stages;
      const bh = minH + (maxH - minH) * t;
      const bx = innerX + 8 + i * (colW + gap);
      const by = cy - bh / 2;
      const role = i < stages ? 'enc' : i === stages ? 'z' : 'dec';
      rects.push({ x: bx, y: by, w: colW, h: bh, role });

      const fill = role === 'enc' ? accentColor : role === 'z' ? palette.highlight : palette.tertiary;
      elems.push({
        kind: 'rect',
        x: round2(bx),
        y: round2(by),
        w: round2(colW),
        h: round2(bh),
        rx: 3,
        fill,
        fillOpacity: role === 'z' ? 0.35 : 0.24,
        stroke: fill,
        strokeWidth: sw,
        objectName: `${role.toUpperCase()} Stage ${i + 1}`,
      });
      elems.push({
        kind: 'text',
        x: round2(bx),
        y: round2(by),
        w: round2(colW),
        h: round2(bh),
        text: role === 'z' ? `z\n(${zDim})` : role === 'enc' ? `E${i + 1}` : `D${i - stages}`,
        fontSize: clamp(fs * 0.85, 7, 10),
        fontWeight: 'bold',
        color: palette.ink,
        align: 'center',
        valign: 'middle',
      });
    }

    // Sequential arrows
    for (let i = 0; i < rects.length - 1; i++) {
      elems.push({
        kind: 'line',
        x1: round2(rects[i].x + rects[i].w),
        y1: round2(cy),
        x2: round2(rects[i + 1].x),
        y2: round2(cy),
        stroke: palette.ink,
        strokeWidth: 1.1,
        arrowEnd: 'triangle',
      });
    }

    // Skip connections from Encoder i to corresponding Decoder
    if (hasSkip) {
      for (let i = 0; i < stages; i++) {
        const enc = rects[i];
        const dec = rects[totalCols - 1 - i];
        const arcLift = 8 + (stages - i) * 4;
        elems.push({
          kind: 'path',
          commands: smoothSplineCommands([
            { x: round2(enc.x + enc.w / 2), y: round2(enc.y) },
            { x: round2((enc.x + dec.x + dec.w) / 2), y: round2(Math.max(innerY + 2, enc.y - arcLift)) },
            { x: round2(dec.x + dec.w / 2), y: round2(dec.y) },
          ]),
          stroke: palette.secondary,
          strokeWidth: round2(sw * 0.85),
          dashArray: '3 2',
        });
      }
    }

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? '输入 x → 压缩隐向量 z → 重构输出 x̂' : 'Input x → Latent z → Reconstructed x̂',
      fontSize: clamp(fs * 0.86, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const ragPipeline: PrimitiveSpec = {
  id: 'rag-pipeline',
  track: 'ai',
  nameZh: 'RAG 检索增强生成管线图',
  nameEn: 'RAG Retrieval-Augmented Pipeline',
  summaryZh: '清晰展现文档切片索引、向量数据库 (Vector DB)、Query Top-k 召回重排与大语言模型可信生成链路。',
  summaryEn: 'End-to-end RAG workflow from chunk embedding & Vector DB to Top-k retrieval, reranking, and grounded LLM output.',
  formulaNote: 'sim(q, d) = q·d / (‖q‖‖d‖)',
  defaultSize: { w: 280, h: 170 },
  defaultParams: {
    topKChunks: 5,
    showReranker: 1,
    strokeWidth: 1.3,
    fontSize: 8.5,
    arrowStyle: 'triangle',
  },
  paramDefs: [
    { key: 'topKChunks', labelZh: '召回切片数 Top-k', labelEn: 'Top-k Chunks', type: 'slider', min: 1, max: 10, step: 1 },
    { key: 'showReranker', labelZh: '启用重排模块', labelEn: 'Cross-Reranker', type: 'slider', min: 0, max: 1, step: 1 },
    { key: 'strokeWidth', labelZh: '连接线粗', labelEn: 'Stroke Width', type: 'slider', min: 0.8, max: 2.3, step: 0.2, unit: 'pt' },
    { key: 'fontSize', labelZh: '文字字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11, step: 0.5, unit: 'pt' },
    {
      key: 'arrowStyle',
      labelZh: '管线箭头',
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
    const topK = Math.round(numParam(params, 'topKChunks', 5, 1, 10));
    const hasRerank = numParam(params, 'showReranker', 1, 0, 1) >= 0.5;
    const sw = numParam(params, 'strokeWidth', 1.3, 0.7, 2.4);
    const fs = numParam(params, 'fontSize', 8.5, 7, 11.5);
    const arrow = arrowParam(params, 'triangle');

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      `RAG 检索增强管线 (Top-${topK})`,
      `RAG Pipeline (Top-${topK})`
    );
    const elems: VectorElement[] = [...headerElements];

    const rowTopY = innerY + 8;
    const rowBotY = innerY + innerH * 0.54;
    const boxH = 26;
    const wBox = clamp((innerW - 44) / 4, 44, 64);

    // Top offline indexing row: Docs -> Embed -> Vector DB
    const xDocs = innerX + 4;
    const xEmb = xDocs + wBox + 14;
    const xDb = xEmb + wBox + 14;

    const addStage = (x: number, y: number, w: number, h: number, label: string, col: string) => {
      elems.push({
        kind: 'rect',
        x: round2(x),
        y: round2(y),
        w: round2(w),
        h: round2(h),
        rx: 4,
        fill: col,
        fillOpacity: 0.18,
        stroke: col,
        strokeWidth: sw,
      });
      elems.push({
        kind: 'text',
        x: round2(x),
        y: round2(y),
        w: round2(w),
        h: round2(h),
        text: label,
        fontSize: clamp(fs * 0.85, 7, 9.8),
        fontWeight: 'semibold',
        color: palette.ink,
        align: 'center',
        valign: 'middle',
      });
    };

    addStage(xDocs, rowTopY, wBox, boxH, lang === 'zh' ? '文献切片\nChunks' : 'Docs\nChunks', palette.mutedInk);
    addStage(xEmb, rowTopY, wBox, boxH, lang === 'zh' ? '向量嵌入\nEmbed' : 'Dense\nEmbed', accentColor);

    // Vector DB cylinder style
    elems.push({
      kind: 'rect',
      x: round2(xDb),
      y: round2(rowTopY + 4),
      w: round2(wBox),
      h: round2(boxH - 4),
      rx: 4,
      fill: palette.tertiary,
      fillOpacity: 0.22,
      stroke: palette.tertiary,
      strokeWidth: sw,
      objectName: 'Vector Database',
    });
    elems.push({
      kind: 'ellipse',
      cx: round2(xDb + wBox / 2),
      cy: round2(rowTopY + 4),
      rx: round2(wBox / 2),
      ry: 4.5,
      fill: palette.cardBg,
      stroke: palette.tertiary,
      strokeWidth: sw,
    });
    elems.push({
      kind: 'text',
      x: round2(xDb),
      y: round2(rowTopY + 8),
      w: round2(wBox),
      h: round2(boxH - 8),
      text: 'Vector DB',
      fontSize: clamp(fs * 0.84, 7, 9.5),
      fontWeight: 'bold',
      color: palette.tertiary,
      align: 'center',
      valign: 'middle',
    });

    elems.push({
      kind: 'line',
      x1: round2(xDocs + wBox),
      y1: round2(rowTopY + boxH / 2),
      x2: round2(xEmb),
      y2: round2(rowTopY + boxH / 2),
      stroke: palette.ink,
      strokeWidth: 1.1,
      arrowEnd: arrow,
    });
    elems.push({
      kind: 'line',
      x1: round2(xEmb + wBox),
      y1: round2(rowTopY + boxH / 2),
      x2: round2(xDb),
      y2: round2(rowTopY + boxH / 2),
      stroke: palette.ink,
      strokeWidth: 1.1,
      arrowEnd: arrow,
    });

    // Bottom online inference row: Query -> Top-k / Rerank -> LLM -> Answer
    const xQuery = innerX + 4;
    const xRet = xQuery + wBox + 14;
    const xLlm = xRet + wBox + 14;
    const xAns = xLlm + wBox + 14;

    addStage(xQuery, rowBotY, wBox, boxH, lang === 'zh' ? '提问\nQuery' : 'User\nQuery', palette.secondary);
    addStage(
      xRet,
      rowBotY,
      wBox,
      boxH,
      hasRerank ? `Top-${topK}\n+Rerank` : `Top-${topK}\nRecall`,
      palette.highlight
    );
    addStage(xLlm, rowBotY, wBox, boxH, lang === 'zh' ? '大模型\nLLM' : 'LLM\nGenerator', accentColor);
    if (xAns + wBox <= innerX + innerW + 2) {
      addStage(xAns, rowBotY, wBox, boxH, lang === 'zh' ? '溯源回答\nCited' : 'Cited\nAnswer', palette.tertiary);
      elems.push({
        kind: 'line',
        x1: round2(xLlm + wBox),
        y1: round2(rowBotY + boxH / 2),
        x2: round2(xAns),
        y2: round2(rowBotY + boxH / 2),
        stroke: palette.ink,
        strokeWidth: 1.1,
        arrowEnd: arrow,
      });
    }

    elems.push({
      kind: 'line',
      x1: round2(xQuery + wBox),
      y1: round2(rowBotY + boxH / 2),
      x2: round2(xRet),
      y2: round2(rowBotY + boxH / 2),
      stroke: palette.ink,
      strokeWidth: 1.1,
      arrowEnd: arrow,
    });
    elems.push({
      kind: 'line',
      x1: round2(xRet + wBox),
      y1: round2(rowBotY + boxH / 2),
      x2: round2(xLlm),
      y2: round2(rowBotY + boxH / 2),
      stroke: palette.ink,
      strokeWidth: 1.1,
      arrowEnd: arrow,
    });

    // Vector DB -> Top-k vertical retrieval arrow
    elems.push({
      kind: 'polygon',
      closed: false,
      points: [
        { x: round2(xDb + wBox / 2), y: round2(rowTopY + boxH) },
        { x: round2(xDb + wBox / 2), y: round2((rowTopY + boxH + rowBotY) * 0.5) },
        { x: round2(xRet + wBox / 2), y: round2((rowTopY + boxH + rowBotY) * 0.5) },
        { x: round2(xRet + wBox / 2), y: round2(rowBotY) },
      ],
      stroke: palette.tertiary,
      strokeWidth: sw,
      dashArray: '3 2',
      arrowEnd: arrow,
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? '知识库索引 + 语义检索 + 幻觉抑制生成' : 'Dense Retrieval + Context Grounding',
      fontSize: clamp(fs * 0.86, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const neuralMlp: PrimitiveSpec = {
  id: 'neural-mlp',
  track: 'ai',
  nameZh: '深度神经网络特征传播图',
  nameEn: 'Deep Neural Network (MLP)',
  summaryZh: '全参数化神经元拓扑与二部图权重连接矩阵，精确展示输入层、隐藏特征层与输出预测层。',
  summaryEn: 'Parametric multi-layer neural network with bipartite synaptic weights across input, hidden, and output layers.',
  formulaNote: 'h⁽ˡ⁺¹⁾ = σ(W⁽ˡ⁾h⁽ˡ⁾ + b⁽ˡ⁾)',
  defaultSize: { w: 235, h: 175 },
  defaultParams: {
    layerCount: 4,
    nodesPerLayer: 4,
    nodeRadius: 7.5,
    strokeWidth: 0.9,
    fontSize: 8.5,
  },
  paramDefs: [
    { key: 'layerCount', labelZh: '网络层数', labelEn: 'Layer Count', type: 'slider', min: 3, max: 5, step: 1 },
    { key: 'nodesPerLayer', labelZh: '隐藏层神经元数', labelEn: 'Hidden Neurons', type: 'slider', min: 3, max: 6, step: 1 },
    { key: 'nodeRadius', labelZh: '神经元半径', labelEn: 'Node Radius', type: 'slider', min: 5, max: 10, step: 0.5, unit: 'pt' },
    { key: 'strokeWidth', labelZh: '突触连接线粗', labelEn: 'Synapse Width', type: 'slider', min: 0.5, max: 1.8, step: 0.1, unit: 'pt' },
    { key: 'fontSize', labelZh: '层级字号', labelEn: 'Font Size', type: 'slider', min: 7, max: 11, step: 0.5, unit: 'pt' },
  ],
  build: (ctx: PrimitiveBuildContext): VectorElement[] => {
    const { palette, accentColor, params, lang } = ctx;
    const layers = Math.round(numParam(params, 'layerCount', 4, 3, 5));
    const hiddenN = Math.round(numParam(params, 'nodesPerLayer', 4, 3, 6));
    const rNode = numParam(params, 'nodeRadius', 7.5, 5, 10);
    const sw = numParam(params, 'strokeWidth', 0.9, 0.5, 2);
    const fs = numParam(params, 'fontSize', 8.5, 7, 11);

    const { innerX, innerY, innerW, innerH, headerElements } = primitiveFrame(
      ctx,
      '深度神经网络前向传播',
      'Deep Neural Network Topology'
    );
    const elems: VectorElement[] = [...headerElements];

    const layerCounts: number[] = [];
    for (let l = 0; l < layers; l++) {
      if (l === 0) layerCounts.push(Math.max(2, hiddenN - 1));
      else if (l === layers - 1) layerCounts.push(2);
      else layerCounts.push(hiddenN);
    }

    const padX = 24;
    const spanX = innerW - padX * 2;
    const cy = innerY + (innerH - 16) * 0.5;
    const usableH = innerH - 28;

    const coords: Array<Array<{ x: number; y: number }>> = layerCounts.map((count, l) => {
      const lx = innerX + padX + (l / (layers - 1)) * spanX;
      const stepY = count <= 1 ? 0 : Math.min(26, usableH / count);
      const startY = cy - ((count - 1) * stepY) / 2;
      return Array.from({ length: count }, (_, i) => ({
        x: round2(lx),
        y: round2(startY + i * stepY),
      }));
    });

    // Bipartite synaptic edges
    for (let l = 0; l < coords.length - 1; l++) {
      coords[l].forEach((a) => {
        coords[l + 1].forEach((b) => {
          elems.push({
            kind: 'line',
            x1: a.x,
            y1: a.y,
            x2: b.x,
            y2: b.y,
            stroke: palette.mutedInk,
            strokeWidth: sw,
          });
        });
      });
    }

    // Neurons
    coords.forEach((col, l) => {
      const fill = l === 0 ? accentColor : l === coords.length - 1 ? palette.secondary : palette.tertiary;
      col.forEach((pt, idx) => {
        elems.push({
          kind: 'ellipse',
          cx: pt.x,
          cy: pt.y,
          rx: round2(rNode),
          ry: round2(rNode),
          fill,
          stroke: palette.ink,
          strokeWidth: 0.9,
          objectName: `Neuron L${l + 1}-${idx + 1}`,
        });
      });
    });

    elems.push({
      kind: 'text',
      x: round2(innerX),
      y: round2(innerY + innerH - 14),
      w: round2(innerW),
      h: 14,
      text: lang === 'zh' ? `输入层 → ${layers - 2} 隐藏层 → 输出预测` : `Input → ${layers - 2} Hidden → Output`,
      fontSize: clamp(fs * 0.88, 7, 10),
      color: palette.mutedInk,
      align: 'center',
      valign: 'middle',
    });

    return elems;
  },
};

export const AI_PRIMITIVES: PrimitiveSpec[] = [
  transformerMha,
  swarmTopology,
  encoderDecoderFlow,
  ragPipeline,
  neuralMlp,
];
