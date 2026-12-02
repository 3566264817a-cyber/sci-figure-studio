import { inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { exportDocumentToPptxUint8Array } from '../src/export/pptxExporter';
import { compileDocumentToElements } from '../src/export/sceneCompiler';
import { renderDocumentToSvgString } from '../src/export/svgExporter';
import { FIGURE_TEMPLATES } from '../src/templates/figureTemplates';

/** Minimal zero-dependency ZIP central-directory parser to verify real OOXML package entries */
function extractZipTextEntries(zipBytes: Uint8Array): Map<string, string> {
  const view = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  const decoder = new TextDecoder('utf-8');
  const entries = new Map<string, string>();

  // Locate End of Central Directory (0x06054b50)
  let eocdOffset = -1;
  for (let i = zipBytes.length - 22; i >= Math.max(0, zipBytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('Invalid ZIP: missing EOCD');

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  let cursor = cdOffset;

  for (let i = 0; i < totalEntries; i++) {
    const sig = view.getUint32(cursor, true);
    if (sig !== 0x02014b50) throw new Error('Invalid ZIP central directory signature');
    const method = view.getUint16(cursor + 10, true);
    const compSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(zipBytes.subarray(cursor + 46, cursor + 46 + nameLen));

    const lfhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const rawSlice = zipBytes.subarray(dataStart, dataStart + compSize);

    let inflated: Uint8Array;
    if (method === 0) {
      inflated = rawSlice;
    } else if (method === 8) {
      inflated = inflateRawSync(rawSlice);
    } else {
      throw new Error(`Unsupported compression method: ${method}`);
    }

    if (name.endsWith('.xml') || name.endsWith('.rels')) {
      entries.set(name, decoder.decode(inflated));
    }
    cursor += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}

describe('Templates, SVG Export, and Native Editable OOXML PPTX Compiler', () => {
  it('provides 5 ready-to-use academic figure templates', () => {
    expect(FIGURE_TEMPLATES.length).toBe(5);
  });

  it('keeps all template nodes, connectors, and annotations strictly inside 960x540 bounds', () => {
    for (const tpl of FIGURE_TEMPLATES) {
      const doc = tpl.buildDocument('zh');
      expect(doc.width).toBe(960);
      expect(doc.height).toBe(540);
      expect(doc.nodes.length).toBeGreaterThanOrEqual(4);

      for (const n of doc.nodes) {
        expect(n.x).toBeGreaterThanOrEqual(0);
        expect(n.y).toBeGreaterThanOrEqual(0);
        expect(n.x + n.w).toBeLessThanOrEqual(doc.width);
        expect(n.y + n.h).toBeLessThanOrEqual(doc.height);
      }

      for (const c of doc.connectors) {
        expect(c.x1).toBeGreaterThanOrEqual(0);
        expect(c.x2).toBeLessThanOrEqual(doc.width);
        expect(c.y1).toBeGreaterThanOrEqual(0);
        expect(c.y2).toBeLessThanOrEqual(doc.height);
      }

      for (const a of doc.annotations) {
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.y).toBeGreaterThanOrEqual(0);
        expect(a.x + a.w).toBeLessThanOrEqual(doc.width);
        expect(a.y + a.h).toBeLessThanOrEqual(doc.height);
      }
    }
  });

  it('ensures zero bounding-box overlap between blocks in every template', () => {
    for (const tpl of FIGURE_TEMPLATES) {
      const doc = tpl.buildDocument('zh');
      for (let i = 0; i < doc.nodes.length; i++) {
        for (let j = i + 1; j < doc.nodes.length; j++) {
          const a = doc.nodes[i];
          const b = doc.nodes[j];
          const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          expect(
            overlapX > 0 && overlapY > 0,
            `${tpl.id}: node ${a.id} overlaps ${b.id}`
          ).toBe(false);
        }
      }
    }
  });

  it('compiles scene with zero raster images and rich native vector element counts', () => {
    for (const tpl of FIGURE_TEMPLATES) {
      const doc = tpl.buildDocument('zh');
      const { stats } = compileDocumentToElements(doc, 'zh');
      expect(stats.rasterImageCount).toBe(0);
      expect(stats.shapeCount).toBeGreaterThan(10);
      expect(stats.textCount).toBeGreaterThan(5);
      expect(stats.totalElements).toBeGreaterThan(40);
    }
  });

  it('serializes clean finite SVG without NaN or undefined attributes', () => {
    for (const tpl of FIGURE_TEMPLATES) {
      const svg = renderDocumentToSvgString(tpl.buildDocument('zh'), 'zh');
      expect(svg.startsWith('<?xml version="1.0"')).toBe(true);
      expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540"');
      expect(svg).toContain('<defs>');
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('undefined');
    }
  });

  it('exports default polymer-composite template to a valid OOXML ZIP .pptx with editable shapes, custGeom paths, and textboxes', async () => {
    const doc = FIGURE_TEMPLATES[0].buildDocument('zh');
    const bytes = await exportDocumentToPptxUint8Array(doc, 'zh');

    expect(bytes.byteLength).toBeGreaterThan(15_000);
    // ZIP local file header PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const xmlEntries = extractZipTextEntries(bytes);
    expect(xmlEntries.has('[Content_Types].xml')).toBe(true);
    expect(xmlEntries.has('ppt/slides/slide1.xml')).toBe(true);

    const slideXml = xmlEntries.get('ppt/slides/slide1.xml')!;
    // Native PowerPoint shapes & custom vector Bezier paths
    expect(slideXml).toContain('<p:sp>');
    expect(slideXml).toContain('<a:prstGeom prst="roundRect">');
    expect(slideXml).toContain('<a:prstGeom prst="ellipse">');
    expect(slideXml).toContain('<a:custGeom>');
    expect(slideXml).toContain('<a:cubicBezTo>');
    // Native editable textboxes (double-click editable in PowerPoint)
    expect(slideXml).toContain('txBox="1"');
    expect(slideXml).toContain('纳米复合高分子多尺度结构设计与力学增韧表征机理图');
    expect(slideXml).toContain('XRD 布拉格衍射原理');
    // Zero raster screenshots embedded
    expect(slideXml).not.toContain('<p:pic>');
  });

  it('exports dark-talk and gb-mono templates to valid OOXML .pptx with matching slide backgrounds', async () => {
    const darkDoc = FIGURE_TEMPLATES[2].buildDocument('en'); // multi-agent-swarm (dark-talk)
    const darkBytes = await exportDocumentToPptxUint8Array(darkDoc, 'en');
    const darkXml = extractZipTextEntries(darkBytes).get('ppt/slides/slide1.xml')!;
    expect(darkXml).toContain('0B1120'); // dark canvas background
    expect(darkXml).toContain('Multi-Agent Swarm Coordination');

    const monoDoc = FIGURE_TEMPLATES[4].buildDocument('zh'); // pid-mechatronics (gb-mono)
    const monoBytes = await exportDocumentToPptxUint8Array(monoDoc, 'zh');
    const monoXml = extractZipTextEntries(monoBytes).get('ppt/slides/slide1.xml')!;
    expect(monoXml).toContain('FFFFFF');
    expect(monoXml).toContain('PID 闭环反馈控制系统');
  });

  it('preserves curved connector endpoints and label textboxes in PPTX export', async () => {
    const doc = FIGURE_TEMPLATES[0].buildDocument('zh');
    doc.connectors.push({
      id: 'c-curve-test',
      x1: 100,
      y1: 200,
      x2: 400,
      y2: 320,
      route: 'curved',
      arrowStart: 'open',
      arrowEnd: 'stealth',
      dashed: true,
      strokeWidth: 2,
      label: '闭环反馈通道',
    });
    const bytes = await exportDocumentToPptxUint8Array(doc, 'zh');
    const slideXml = extractZipTextEntries(bytes).get('ppt/slides/slide1.xml')!;
    expect(slideXml).toContain('闭环反馈通道');
    expect(slideXml).toContain('<a:prstDash val="dash"/>');
  });
});
