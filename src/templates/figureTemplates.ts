import { PRIMITIVE_MAP } from '../primitives';
import { CanvasNode, FigureTemplate } from '../types/scene';

function makeNode(
  id: string,
  primitiveId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  overrides: Record<string, number | string> = {},
  customTitle?: string,
  accentOverride?: string
): CanvasNode {
  const spec = PRIMITIVE_MAP[primitiveId];
  return {
    id,
    primitiveId,
    x,
    y,
    w,
    h,
    params: { ...(spec?.defaultParams ?? {}), ...overrides },
    customTitle,
    accentOverride,
    showFrame: true,
  };
}

export const FIGURE_TEMPLATES: FigureTemplate[] = [
  {
    id: 'polymer-composite',
    nameZh: '《高分子复合材料表征机理图》',
    nameEn: 'Polymer Nanocomposite Mechanism & Characterization',
    categoryZh: '高分子 / 材料科学',
    categoryEn: 'Polymer & Materials',
    descriptionZh: '串联嵌段共聚物分子设计、纳米片层界面分散、XRD/DSC 结构热分析与拉伸细颈增韧机理。',
    descriptionEn: 'End-to-end schematic linking copolymer design, nanofiller interphase, XRD/DSC, and tensile necking.',
    buildDocument: (lang) => ({
      id: 'polymer-composite',
      title:
        lang === 'zh'
          ? '纳米复合高分子多尺度结构设计与力学增韧表征机理图'
          : 'Multiscale Polymer Nanocomposite Design & Characterization Mechanism',
      subtitle:
        lang === 'zh'
          ? '分子链段调控 → 纳米界面渗流网络 → 晶态与热稳定性表征 → 拉伸细颈取向强化（导出 PPTX 后可双击编辑）'
          : 'Chain architecture → Nanofiller interphase → XRD/DSC characterization → Strain-induced necking',
      paletteId: 'nature',
      width: 960,
      height: 540,
      nodes: [
        makeNode('n1', 'copolymer-chain', 26, 62, 275, 195, {
          repeatCount: 8,
          blockRatioPct: 50,
          graftDensity: 2,
        }),
        makeNode('n2', 'nanocomposite-interphase', 338, 62, 275, 195, {
          fillerCount: 6,
          interphaseThickness: 4.5,
          alignmentPct: 70,
        }),
        makeNode('n3', 'xrd-bragg', 650, 62, 284, 195, {
          braggAngleDeg: 22,
          planeCount: 3,
          beamSpread: 16,
        }),
        makeNode('n4', 'dsc-tga-furnace', 120, 296, 300, 210, {
          coilTurns: 5,
          furnaceHeatPct: 72,
        }),
        makeNode('n5', 'tensile-dogbone', 486, 296, 355, 210, {
          neckStrainPct: 45,
          gaugeWidthRatio: 44,
        }),
      ],
      connectors: [
        {
          id: 'c1',
          x1: 301,
          y1: 160,
          x2: 338,
          y2: 160,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
          label: lang === 'zh' ? '界面接枝' : 'Grafting',
        },
        {
          id: 'c2',
          x1: 613,
          y1: 160,
          x2: 650,
          y2: 160,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
          label: lang === 'zh' ? '晶面验证' : 'XRD Check',
        },
        {
          id: 'c3',
          x1: 475,
          y1: 257,
          x2: 270,
          y2: 296,
          route: 'elbow',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: true,
          strokeWidth: 1.5,
          label: lang === 'zh' ? 'Tg / Tm 测定' : 'Thermal Tg/Tm',
        },
        {
          id: 'c4',
          x1: 420,
          y1: 400,
          x2: 486,
          y2: 400,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
          label: lang === 'zh' ? '强韧化验证' : 'Toughening',
        },
      ],
      annotations: [
        {
          id: 'a1',
          x: 26,
          y: 265,
          w: 150,
          h: 22,
          text: lang === 'zh' ? '① 分子工程设计' : '1. Molecular Design',
          fontSize: 9.5,
          bold: true,
          align: 'center',
          style: 'badge',
        },
        {
          id: 'a2',
          x: 800,
          y: 265,
          w: 134,
          h: 22,
          text: lang === 'zh' ? '② 结晶 / 热分析验证' : '2. XRD & DSC Audit',
          fontSize: 9.5,
          bold: true,
          align: 'center',
          style: 'card',
        },
        {
          id: 'a3',
          x: 846,
          y: 356,
          w: 94,
          h: 78,
          text:
            lang === 'zh'
              ? '关键指标\n断裂伸长 +142%\n模量 +38%'
              : 'Key Gains\nElongation +142%\nModulus +38%',
          fontSize: 8.5,
          bold: true,
          align: 'center',
          style: 'card',
        },
      ],
    }),
  },
  {
    id: 'bearing-diagnosis',
    nameZh: '《轴承故障诊断技术路线图》',
    nameEn: 'Bearing Fault Diagnosis Pipeline',
    categoryZh: '机械振动 / 智能运维',
    categoryEn: 'Mechanics & PHM',
    descriptionZh: '完整呈现滚动轴承物理点蚀、弹簧-阻尼振动响应、编码器-解码器特征解调与神经网络健康判别。',
    descriptionEn: 'Pipeline from bearing raceway spall and SDOF vibration dynamics to latent demodulation and fault classification.',
    buildDocument: (lang) => ({
      id: 'bearing-diagnosis',
      title:
        lang === 'zh'
          ? '滚动轴承故障物理建模与白盒智能诊断技术路线图'
          : 'Rolling Bearing Fault Physics & Explainable Diagnosis Pipeline',
      subtitle:
        lang === 'zh'
          ? '物理滚道点蚀 → SDOF 冲击动力学响应 → 隐空间降噪解调 → 故障模式分类决策'
          : 'Raceway Spall Geometry → SDOF Impact Dynamics → Latent Denoising → Fault Classification',
      paletteId: 'acs',
      width: 960,
      height: 540,
      nodes: [
        makeNode('n1', 'ball-bearing', 26, 72, 210, 215, {
          ballCount: 8,
          pitchRatio: 64,
          defectToggle: 1,
        }),
        makeNode('n2', 'spring-damper', 268, 72, 210, 215, {
          springCoils: 6,
          compressionPct: 35,
        }),
        makeNode('n3', 'encoder-decoder-flow', 510, 72, 225, 215, {
          stageCount: 3,
          latentDims: 64,
          skipConnections: 1,
        }),
        makeNode('n4', 'neural-mlp', 766, 72, 168, 215, {
          layerCount: 3,
          nodesPerLayer: 4,
        }),
        makeNode('n5', 'planetary-gear', 180, 314, 240, 200, {
          planetCount: 3,
          sunTeeth: 14,
        }),
        makeNode('n6', 'pid-control-loop', 485, 314, 340, 200, {
          pGainPct: 70,
          iGainPct: 45,
          dGainPct: 30,
        }),
      ],
      connectors: [
        {
          id: 'c1',
          x1: 236,
          y1: 180,
          x2: 268,
          y2: 180,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c2',
          x1: 478,
          y1: 180,
          x2: 510,
          y2: 180,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c3',
          x1: 735,
          y1: 180,
          x2: 766,
          y2: 180,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c4',
          x1: 420,
          y1: 414,
          x2: 485,
          y2: 414,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'stealth',
          dashed: false,
          strokeWidth: 1.8,
          label: lang === 'zh' ? '主动抑振' : 'Active Damping',
        },
      ],
      annotations: [
        {
          id: 'a1',
          x: 26,
          y: 350,
          w: 132,
          h: 64,
          text:
            lang === 'zh'
              ? '监测工况\n转速: 1800 RPM\nBPFO: 107.4 Hz'
              : 'Telemetry\n1800 RPM\nBPFO: 107.4 Hz',
          fontSize: 9,
          bold: true,
          align: 'center',
          style: 'card',
        },
      ],
    }),
  },
  {
    id: 'multi-agent-swarm',
    nameZh: '《多智能体 RAG 协作架构图》',
    nameEn: 'Multi-Agent Swarm & RAG Architecture',
    categoryZh: 'AI / 大模型系统',
    categoryEn: 'AI & Agents',
    descriptionZh: '深色学术汇报风格：多智能体 Swarm 调度中枢、RAG 知识检索管线与 Transformer 注意力推理内核协同。',
    descriptionEn: 'Dark-theme keynote diagram combining Multi-Agent Swarm coordination, RAG pipeline, and Transformer MHA.',
    buildDocument: (lang) => ({
      id: 'multi-agent-swarm',
      title:
        lang === 'zh'
          ? '多智能体 Swarm 协同与检索增强推理系统架构图'
          : 'Multi-Agent Swarm Coordination & RAG Inference Architecture',
      subtitle:
        lang === 'zh'
          ? 'Swarm 共享消息板调度 → 向量库语义召回重排 → 多头注意力基座推理与自动化闭环验真'
          : 'Swarm Message Bus → Dense Vector Retrieval & Rerank → Transformer MHA Reasoning Engine',
      paletteId: 'dark-talk',
      width: 960,
      height: 540,
      nodes: [
        makeNode('n1', 'swarm-topology', 28, 72, 275, 225, {
          workerCount: 5,
          meshDensityPct: 60,
        }),
        makeNode('n2', 'rag-pipeline', 340, 72, 315, 225, {
          topKChunks: 5,
          showReranker: 1,
        }),
        makeNode('n3', 'transformer-mha', 692, 72, 242, 225, {
          numHeads: 4,
          layerDepth: 2,
        }),
        makeNode('n4', 'encoder-decoder-flow', 160, 326, 360, 186, {
          stageCount: 3,
          latentDims: 128,
          skipConnections: 1,
        }),
        makeNode('n5', 'neural-mlp', 560, 326, 265, 186, {
          layerCount: 4,
          nodesPerLayer: 5,
        }),
      ],
      connectors: [
        {
          id: 'c1',
          x1: 303,
          y1: 184,
          x2: 340,
          y2: 184,
          route: 'straight',
          arrowStart: 'triangle',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c2',
          x1: 655,
          y1: 184,
          x2: 692,
          y2: 184,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c3',
          x1: 520,
          y1: 420,
          x2: 560,
          y2: 420,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c4',
          x1: 790,
          y1: 297,
          x2: 790,
          y2: 326,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'stealth',
          dashed: true,
          strokeWidth: 1.5,
        },
      ],
      annotations: [
        {
          id: 'a1',
          x: 28,
          y: 356,
          w: 112,
          h: 64,
          text:
            lang === 'zh'
              ? '安全门禁\n100% 溯源\n零黑盒幻觉'
              : 'Safety Gate\nGrounded\nCitations',
          fontSize: 9,
          bold: true,
          align: 'center',
          style: 'badge',
        },
      ],
    }),
  },
  {
    id: 'electrospun-membrane',
    nameZh: '《静电纺丝纳米纤维膜制备与力学图》',
    nameEn: 'Electrospun Nanofiber Membrane Process',
    categoryZh: '高分子加工 / 纳米纤维',
    categoryEn: 'Polymer Processing',
    descriptionZh: '从高压静电纺丝泰勒锥射流、碳纳米管 sp² 晶格增强、折叠片晶取向到万能试验机力学验证。',
    descriptionEn: 'From Taylor cone electrospinning and CNT reinforcement to crystalline lamellae and UTM mechanical testing.',
    buildDocument: (lang) => ({
      id: 'electrospun-membrane',
      title:
        lang === 'zh'
          ? '碳纳米管增强静电纺丝半结晶纳米纤维膜制备与测试路线'
          : 'CNT-Reinforced Electrospun Semicrystalline Nanofiber Workflow',
      subtitle:
        lang === 'zh'
          ? '高压泰勒锥射流成丝 → sp² 碳管沿轴向取向 → 诱导片晶结晶生长 → 万能试验机原位测试'
          : 'Taylor Cone Spinning → Axial CNT Alignment → Induced Lamellae Crystallization → UTM Testing',
      paletteId: 'nature',
      width: 960,
      height: 540,
      nodes: [
        makeNode('n1', 'electrospinning-nozzle', 26, 70, 290, 200, {
          voltageKv: 20,
          whipAmplitude: 18,
        }),
        makeNode('n2', 'graphene-cnt', 350, 70, 275, 200, {
          ringsX: 6,
          ringsY: 4,
          tubeCurvaturePct: 75,
        }),
        makeNode('n3', 'semicrystalline-lamellae', 660, 70, 274, 200, {
          lamellaeCount: 2,
          chainDensity: 8,
          stemTiltDeg: 10,
        }),
        makeNode('n4', 'universal-tester', 90, 294, 240, 220, {
          crossheadTravelPct: 60,
        }),
        makeNode('n5', 'crystal-unit-cell', 376, 294, 240, 220, {
          latticeType: 'FCC',
          cellLayers: 1,
        }),
        makeNode('n6', 'confocal-raman', 660, 294, 274, 220, {
          focalAperture: 65,
        }),
      ],
      connectors: [
        {
          id: 'c1',
          x1: 316,
          y1: 170,
          x2: 350,
          y2: 170,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c2',
          x1: 625,
          y1: 170,
          x2: 660,
          y2: 170,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c3',
          x1: 330,
          y1: 404,
          x2: 376,
          y2: 404,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: true,
          strokeWidth: 1.5,
        },
        {
          id: 'c4',
          x1: 616,
          y1: 404,
          x2: 660,
          y2: 404,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: true,
          strokeWidth: 1.5,
        },
      ],
      annotations: [],
    }),
  },
  {
    id: 'pid-mechatronics',
    nameZh: '《行星齿轮伺服系统闭环控制图》',
    nameEn: 'Planetary Servo Mechatronic Control',
    categoryZh: '国标黑白 / 机电控制',
    categoryEn: 'Mechatronics & Control',
    descriptionZh: '简约黑白国标学位论文风：PID 控制器、行星齿轮减速器、弹簧-阻尼负载与悬臂梁挠度模型。',
    descriptionEn: 'Print-ready monochrome thesis style combining PID loop, planetary gear reducer, SDOF load, and cantilever deflection.',
    buildDocument: (lang) => ({
      id: 'pid-mechatronics',
      title:
        lang === 'zh'
          ? '精密行星伺服作动器闭环控制与柔性负载动力学模型'
          : 'Precision Planetary Servo Actuator Control & Flexible Load Model',
      subtitle:
        lang === 'zh'
          ? '简约黑白国标学位论文风 · 导出 PowerPoint 可直接调整框图、齿数与文字标注'
          : 'Print-ready GB/T monochrome style · Fully editable native PowerPoint shapes & labels',
      paletteId: 'gb-mono',
      width: 960,
      height: 540,
      nodes: [
        makeNode('n1', 'pid-control-loop', 26, 70, 420, 210, {
          pGainPct: 75,
          iGainPct: 45,
          dGainPct: 30,
        }),
        makeNode('n2', 'planetary-gear', 490, 70, 220, 210, {
          planetCount: 3,
          sunTeeth: 14,
          carrierAngleDeg: 35,
        }),
        makeNode('n3', 'spring-damper', 738, 70, 196, 210, {
          springCoils: 6,
          compressionPct: 40,
        }),
        makeNode('n4', 'cantilever-beam', 180, 310, 380, 200, {
          tipLoadPct: 55,
          beamLengthRatio: 80,
        }),
        makeNode('n5', 'ball-bearing', 600, 310, 230, 200, {
          ballCount: 10,
          defectToggle: 0,
        }),
      ],
      connectors: [
        {
          id: 'c1',
          x1: 446,
          y1: 175,
          x2: 490,
          y2: 175,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
          label: lang === 'zh' ? '驱动力矩' : 'Torque',
        },
        {
          id: 'c2',
          x1: 710,
          y1: 175,
          x2: 738,
          y2: 175,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'triangle',
          dashed: false,
          strokeWidth: 1.8,
        },
        {
          id: 'c3',
          x1: 560,
          y1: 410,
          x2: 600,
          y2: 410,
          route: 'straight',
          arrowStart: 'none',
          arrowEnd: 'open',
          dashed: true,
          strokeWidth: 1.5,
        },
      ],
      annotations: [
        {
          id: 'a1',
          x: 26,
          y: 365,
          w: 132,
          h: 64,
          text:
            lang === 'zh'
              ? '国标排版建议\n线宽 ≥ 0.75 pt\n字号 9–10.5 pt'
              : 'Print Spec\nStroke ≥ 0.75 pt\nText 9–10.5 pt',
          fontSize: 9,
          bold: true,
          align: 'center',
          style: 'card',
        },
      ],
    }),
  },
];

export const TEMPLATE_MAP: Record<string, FigureTemplate> = Object.fromEntries(
  FIGURE_TEMPLATES.map((t) => [t.id, t])
);
