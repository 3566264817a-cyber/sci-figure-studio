export type PaletteId = 'nature' | 'acs' | 'gb-mono' | 'dark-talk';

export type TrackId = 'polymer' | 'characterization' | 'mechanics' | 'ai';

export type ArrowStyle = 'triangle' | 'stealth' | 'open' | 'none';

export interface JournalPalette {
  id: PaletteId;
  nameZh: string;
  nameEn: string;
  badgeZh: string;
  isDark: boolean;
  canvasBg: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  mutedInk: string;
  primary: string;
  secondary: string;
  tertiary: string;
  quaternary: string;
  highlight: string;
  surfaceAlt: string;
  gridDot: string;
}

export type PathCommand =
  | { type: 'M'; x: number; y: number }
  | { type: 'L'; x: number; y: number }
  | { type: 'Q'; cx: number; cy: number; x: number; y: number }
  | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { type: 'Z' };

export interface BaseVectorMeta {
  objectName?: string;
}

export interface RectElement extends BaseVectorMeta {
  kind: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashArray?: string;
  rotate?: number;
}

export interface EllipseElement extends BaseVectorMeta {
  kind: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashArray?: string;
  rotate?: number;
}

export interface LineElement extends BaseVectorMeta {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
  strokeWidth: number;
  dashArray?: string;
  arrowStart?: ArrowStyle;
  arrowEnd?: ArrowStyle;
}

export interface PolygonElement extends BaseVectorMeta {
  kind: 'polygon';
  points: Array<{ x: number; y: number }>;
  closed?: boolean;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashArray?: string;
  arrowStart?: ArrowStyle;
  arrowEnd?: ArrowStyle;
}

export interface PathElement extends BaseVectorMeta {
  kind: 'path';
  commands: PathCommand[];
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeWidth?: number;
  dashArray?: string;
}

export interface TextElement extends BaseVectorMeta {
  kind: 'text';
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  fontSize: number;
  color: string;
  fontWeight?: 'normal' | 'semibold' | 'bold';
  fontStyle?: 'normal' | 'italic';
  fontFamily?: string;
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'middle' | 'bottom';
  bgFill?: string;
  bgOpacity?: number;
  bgStroke?: string;
  bgStrokeWidth?: number;
  bgRx?: number;
  rotate?: number;
}

export type VectorElement =
  | RectElement
  | EllipseElement
  | LineElement
  | PolygonElement
  | PathElement
  | TextElement;

export interface ParamOption {
  value: string;
  labelZh: string;
  labelEn: string;
}

export interface ParamDef {
  key: string;
  labelZh: string;
  labelEn: string;
  type: 'slider' | 'select';
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: ParamOption[];
}

export interface PrimitiveSpec {
  id: string;
  track: TrackId;
  nameZh: string;
  nameEn: string;
  summaryZh: string;
  summaryEn: string;
  formulaNote?: string;
  defaultSize: { w: number; h: number };
  defaultParams: Record<string, number | string>;
  paramDefs: ParamDef[];
  build: (ctx: PrimitiveBuildContext) => VectorElement[];
}

export interface PrimitiveBuildContext {
  x: number;
  y: number;
  w: number;
  h: number;
  params: Record<string, number | string>;
  palette: JournalPalette;
  accentColor: string;
  lang: 'zh' | 'en';
  customTitle?: string;
}

export interface CanvasNode {
  id: string;
  primitiveId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  params: Record<string, number | string>;
  customTitle?: string;
  accentOverride?: string;
  showFrame?: boolean;
}

export type ConnectorRoute = 'straight' | 'elbow' | 'curved';

export interface CanvasConnector {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  route: ConnectorRoute;
  arrowStart: ArrowStyle;
  arrowEnd: ArrowStyle;
  dashed: boolean;
  strokeWidth: number;
  color?: string;
  label?: string;
}

export type AnnotationStyle = 'plain' | 'card' | 'badge';

export interface CanvasAnnotation {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  fontSize: number;
  bold?: boolean;
  italic?: boolean;
  align: 'left' | 'center' | 'right';
  style: AnnotationStyle;
  color?: string;
  bgColor?: string;
}

export interface CanvasDocument {
  id: string;
  title: string;
  subtitle: string;
  paletteId: PaletteId;
  width: number;
  height: number;
  nodes: CanvasNode[];
  connectors: CanvasConnector[];
  annotations: CanvasAnnotation[];
}

export interface FigureTemplate {
  id: string;
  nameZh: string;
  nameEn: string;
  categoryZh: string;
  categoryEn: string;
  descriptionZh: string;
  descriptionEn: string;
  buildDocument: (lang: 'zh' | 'en') => CanvasDocument;
}
