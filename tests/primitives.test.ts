import { describe, expect, it } from 'vitest';
import { JOURNAL_PALETTES, PALETTE_LIST } from '../src/palettes/journalPalettes';
import { PRIMITIVE_MAP, PRIMITIVE_REGISTRY } from '../src/primitives';
import { VectorElement } from '../src/types/scene';

function assertFiniteVectorElements(elements: VectorElement[], label: string): void {
  expect(elements.length, `${label} should emit elements`).toBeGreaterThan(0);

  for (const el of elements) {
    switch (el.kind) {
      case 'rect':
        expect(Number.isFinite(el.x), `${label} rect.x`).toBe(true);
        expect(Number.isFinite(el.y), `${label} rect.y`).toBe(true);
        expect(Number.isFinite(el.w) && el.w >= 0, `${label} rect.w`).toBe(true);
        expect(Number.isFinite(el.h) && el.h >= 0, `${label} rect.h`).toBe(true);
        break;
      case 'ellipse':
        expect(Number.isFinite(el.cx), `${label} ellipse.cx`).toBe(true);
        expect(Number.isFinite(el.cy), `${label} ellipse.cy`).toBe(true);
        expect(Number.isFinite(el.rx) && el.rx > 0, `${label} ellipse.rx`).toBe(true);
        expect(Number.isFinite(el.ry) && el.ry > 0, `${label} ellipse.ry`).toBe(true);
        break;
      case 'line':
        expect(Number.isFinite(el.x1), `${label} line.x1`).toBe(true);
        expect(Number.isFinite(el.y1), `${label} line.y1`).toBe(true);
        expect(Number.isFinite(el.x2), `${label} line.x2`).toBe(true);
        expect(Number.isFinite(el.y2), `${label} line.y2`).toBe(true);
        expect(Number.isFinite(el.strokeWidth) && el.strokeWidth > 0).toBe(true);
        break;
      case 'polygon':
        expect(el.points.length).toBeGreaterThanOrEqual(2);
        for (const p of el.points) {
          expect(Number.isFinite(p.x), `${label} polygon.x`).toBe(true);
          expect(Number.isFinite(p.y), `${label} polygon.y`).toBe(true);
        }
        break;
      case 'path':
        expect(el.commands.length).toBeGreaterThanOrEqual(2);
        for (const cmd of el.commands) {
          if (cmd.type === 'M' || cmd.type === 'L') {
            expect(Number.isFinite(cmd.x), `${label} path.x`).toBe(true);
            expect(Number.isFinite(cmd.y), `${label} path.y`).toBe(true);
          } else if (cmd.type === 'Q') {
            expect(Number.isFinite(cmd.cx) && Number.isFinite(cmd.cy)).toBe(true);
            expect(Number.isFinite(cmd.x) && Number.isFinite(cmd.y)).toBe(true);
          } else if (cmd.type === 'C') {
            expect(Number.isFinite(cmd.x1) && Number.isFinite(cmd.y1)).toBe(true);
            expect(Number.isFinite(cmd.x2) && Number.isFinite(cmd.y2)).toBe(true);
            expect(Number.isFinite(cmd.x) && Number.isFinite(cmd.y)).toBe(true);
          }
        }
        break;
      case 'text':
        expect(Number.isFinite(el.x) && Number.isFinite(el.y)).toBe(true);
        expect(Number.isFinite(el.w) && el.w > 0).toBe(true);
        expect(Number.isFinite(el.h) && el.h > 0).toBe(true);
        expect(Number.isFinite(el.fontSize) && el.fontSize > 0).toBe(true);
        expect(el.text.includes('NaN')).toBe(false);
        break;
    }
  }
}

describe('Parametric STEM Primitives Engine (21 Primitives)', () => {
  it('registers at least 20 primitives covering all 4 STEM tracks', () => {
    expect(PRIMITIVE_REGISTRY.length).toBeGreaterThanOrEqual(20);
    const tracks = new Set(PRIMITIVE_REGISTRY.map((p) => p.track));
    expect(tracks).toEqual(new Set(['polymer', 'characterization', 'mechanics', 'ai']));
  });

  it('provides at least 3 real-time sliders per primitive', () => {
    for (const spec of PRIMITIVE_REGISTRY) {
      const sliders = spec.paramDefs.filter((d) => d.type === 'slider');
      expect(sliders.length, `${spec.id} slider count`).toBeGreaterThanOrEqual(3);
      expect(spec.paramDefs.length, `${spec.id} param count`).toBeGreaterThanOrEqual(4);
    }
  });

  it('produces finite zero-NaN geometry across all 21 primitives under default and extreme bounds', () => {
    for (const spec of PRIMITIVE_REGISTRY) {
      const minParams: Record<string, number | string> = { ...spec.defaultParams };
      const maxParams: Record<string, number | string> = { ...spec.defaultParams };
      for (const pd of spec.paramDefs) {
        if (pd.type === 'slider') {
          if (pd.min !== undefined) minParams[pd.key] = pd.min;
          if (pd.max !== undefined) maxParams[pd.key] = pd.max;
        } else if (pd.options && pd.options.length > 0) {
          minParams[pd.key] = pd.options[0].value;
          maxParams[pd.key] = pd.options[pd.options.length - 1].value;
        }
      }

      for (const [tag, params] of [
        ['default', spec.defaultParams],
        ['min', minParams],
        ['max', maxParams],
      ] as const) {
        const elems = spec.build({
          x: 20,
          y: 30,
          w: spec.defaultSize.w,
          h: spec.defaultSize.h,
          params,
          palette: JOURNAL_PALETTES.nature,
          accentColor: JOURNAL_PALETTES.nature.primary,
          lang: 'zh',
        });
        assertFiniteVectorElements(elems, `${spec.id} (${tag})`);
      }
    }
  });

  it('renders cleanly across all 4 international journal palettes and zh/en languages', () => {
    expect(PALETTE_LIST.length).toBe(4);
    for (const pal of PALETTE_LIST) {
      for (const lang of ['zh', 'en'] as const) {
        for (const spec of PRIMITIVE_REGISTRY) {
          const elems = spec.build({
            x: 0,
            y: 0,
            w: spec.defaultSize.w,
            h: spec.defaultSize.h,
            params: spec.defaultParams,
            palette: pal,
            accentColor: pal.primary,
            lang,
          });
          expect(elems.length).toBeGreaterThan(2);
        }
      }
    }
  });

  it('computes exact atom counts for SC (8), BCC (9), and FCC (14) crystal unit cells', () => {
    const spec = PRIMITIVE_MAP['crystal-unit-cell'];
    const countAtoms = (latticeType: string) =>
      spec
        .build({
          x: 0,
          y: 0,
          w: 220,
          h: 195,
          params: { ...spec.defaultParams, latticeType, cellLayers: 1 },
          palette: JOURNAL_PALETTES.nature,
          accentColor: JOURNAL_PALETTES.nature.primary,
          lang: 'en',
        })
        .filter((e) => e.kind === 'ellipse' && e.objectName?.startsWith('Atom ')).length;

    expect(countAtoms('SC')).toBe(8);
    expect(countAtoms('BCC')).toBe(9);
    expect(countAtoms('FCC')).toBe(14);
  });

  it('enforces Zr = Zs + 2*Zp epicyclic meshing geometry in planetary gear primitive', () => {
    const spec = PRIMITIVE_MAP['planetary-gear'];
    const elems = spec.build({
      x: 0,
      y: 0,
      w: 220,
      h: 195,
      params: { ...spec.defaultParams, sunTeeth: 14, planetCount: 3 },
      palette: JOURNAL_PALETTES.acs,
      accentColor: JOURNAL_PALETTES.acs.primary,
      lang: 'en',
    });
    const footer = elems.find((e) => e.kind === 'text' && e.text.includes('Ring='));
    expect(footer && footer.kind === 'text' ? footer.text : '').toContain('Sun=14 · Planet=10 · Ring=34');
    const planetPolys = elems.filter(
      (e) => e.kind === 'polygon' && e.objectName?.startsWith('Planet Gear')
    );
    expect(planetPolys.length).toBe(3);
  });

  it('keeps tensile dogbone neck radius smaller as neckStrainPct increases', () => {
    const spec = PRIMITIVE_MAP['tensile-dogbone'];
    const getSpanAtCenter = (neckStrainPct: number) => {
      const elems = spec.build({
        x: 0,
        y: 0,
        w: 260,
        h: 165,
        params: { ...spec.defaultParams, neckStrainPct },
        palette: JOURNAL_PALETTES.nature,
        accentColor: JOURNAL_PALETTES.nature.primary,
        lang: 'zh',
      });
      const path = elems.find((e) => e.kind === 'path' && e.objectName === 'Dumbbell Specimen');
      expect(path).toBeDefined();
      if (!path || path.kind !== 'path') return 0;
      const midYs = path.commands
        .filter((c): c is Extract<typeof c, { x: number; y: number }> => 'x' in c && Math.abs(c.x - 130) < 2)
        .map((c) => c.y);
      return Math.max(...midYs) - Math.min(...midYs);
    };

    expect(getSpanAtCenter(70)).toBeLessThan(getSpanAtCenter(0));
  });

  it('scales rolling ball count accurately in ball-bearing primitive', () => {
    const spec = PRIMITIVE_MAP['ball-bearing'];
    const elems = spec.build({
      x: 0,
      y: 0,
      w: 215,
      h: 195,
      params: { ...spec.defaultParams, ballCount: 12 },
      palette: JOURNAL_PALETTES['gb-mono'],
      accentColor: JOURNAL_PALETTES['gb-mono'].primary,
      lang: 'zh',
    });
    const balls = elems.filter((e) => e.kind === 'ellipse' && e.objectName?.startsWith('Rolling Ball'));
    expect(balls.length).toBe(12);
  });
});
