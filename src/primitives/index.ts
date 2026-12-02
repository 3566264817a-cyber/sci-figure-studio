import { PrimitiveBuildContext, PrimitiveSpec, TrackId, VectorElement } from '../types/scene';
import { POLYMER_PRIMITIVES } from './polymerMaterials';
import { CHARACTERIZATION_PRIMITIVES } from './characterizationInstruments';
import { MECHANICS_PRIMITIVES } from './mechanicsControl';
import { AI_PRIMITIVES } from './aiComputing';

export const TRACK_META: Record<
  TrackId,
  { id: TrackId; labelZh: string; labelEn: string; shortZh: string; shortEn: string }
> = {
  polymer: {
    id: 'polymer',
    labelZh: '高分子与材料',
    labelEn: 'Polymer & Materials',
    shortZh: '高分子材料',
    shortEn: 'Polymer',
  },
  characterization: {
    id: 'characterization',
    labelZh: '实验表征与仪器',
    labelEn: 'Characterization & Instruments',
    shortZh: '表征仪器',
    shortEn: 'Instruments',
  },
  mechanics: {
    id: 'mechanics',
    labelZh: '机械与控制',
    labelEn: 'Mechanics & Control',
    shortZh: '机械控制',
    shortEn: 'Mechanics',
  },
  ai: {
    id: 'ai',
    labelZh: 'AI 与计算科学',
    labelEn: 'AI & Computing',
    shortZh: 'AI 计算',
    shortEn: 'AI & CS',
  },
};

export const PRIMITIVE_REGISTRY: PrimitiveSpec[] = [
  ...POLYMER_PRIMITIVES,
  ...CHARACTERIZATION_PRIMITIVES,
  ...MECHANICS_PRIMITIVES,
  ...AI_PRIMITIVES,
];

export const PRIMITIVE_MAP: Record<string, PrimitiveSpec> = Object.fromEntries(
  PRIMITIVE_REGISTRY.map((p) => [p.id, p])
);

export function renderPrimitive(primitiveId: string, ctx: PrimitiveBuildContext): VectorElement[] {
  const spec = PRIMITIVE_MAP[primitiveId];
  if (!spec) {
    return [
      {
        kind: 'rect',
        x: ctx.x,
        y: ctx.y,
        w: ctx.w,
        h: ctx.h,
        rx: 6,
        fill: ctx.palette.surfaceAlt,
        stroke: ctx.palette.secondary,
        strokeWidth: 1.5,
      },
      {
        kind: 'text',
        x: ctx.x,
        y: ctx.y,
        w: ctx.w,
        h: ctx.h,
        text: `Unknown: ${primitiveId}`,
        fontSize: 10,
        color: ctx.palette.secondary,
        align: 'center',
        valign: 'middle',
      },
    ];
  }
  return spec.build(ctx);
}
