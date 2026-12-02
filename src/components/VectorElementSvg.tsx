import React, { useMemo } from 'react';
import { collectArrowMarkers } from '../export/svgExporter';
import { commandsToSvgD, round2 } from '../primitives/mathHelpers';
import { ArrowStyle, VectorElement } from '../types/scene';

interface VectorElementSvgProps {
  elements: VectorElement[];
  idPrefix: string;
}

function markerRefId(prefix: string, style: ArrowStyle, color: string, end: 'start' | 'end'): string {
  return `${prefix}-arrow-${style}-${end}-${color.replace('#', '').toLowerCase()}`;
}

export const VectorElementSvg: React.FC<VectorElementSvgProps> = ({ elements, idPrefix }) => {
  const markers = useMemo(() => collectArrowMarkers(elements), [elements]);

  return (
    <>
      <defs>
        {markers.map((m) => {
          const refId = markerRefId(idPrefix, m.style, m.color, m.end);
          const orient = m.end === 'start' ? 'auto-start-reverse' : 'auto';
          if (m.style === 'open') {
            return (
              <marker
                key={refId}
                id={refId}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient={orient}
              >
                <path
                  d="M 1.5 1.5 L 8.5 5 L 1.5 8.5"
                  fill="none"
                  stroke={m.color}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </marker>
            );
          }
          if (m.style === 'stealth') {
            return (
              <marker
                key={refId}
                id={refId}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient={orient}
              >
                <path d="M 1 1.5 L 9.2 5 L 1 8.5 L 3 5 Z" fill={m.color} />
              </marker>
            );
          }
          return (
            <marker
              key={refId}
              id={refId}
              viewBox="0 0 10 10"
              refX="8.5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient={orient}
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 Z" fill={m.color} />
            </marker>
          );
        })}
      </defs>

      {elements.map((el, idx) => {
        switch (el.kind) {
          case 'rect': {
            const rot = el.rotate
              ? `rotate(${round2(el.rotate)} ${round2(el.x + el.w / 2)} ${round2(el.y + el.h / 2)})`
              : undefined;
            return (
              <rect
                key={idx}
                x={el.x}
                y={el.y}
                width={el.w}
                height={el.h}
                rx={el.rx}
                fill={el.fill ?? 'none'}
                fillOpacity={el.fillOpacity}
                stroke={el.stroke ?? 'none'}
                strokeWidth={el.strokeWidth ?? 0}
                strokeDasharray={el.dashArray}
                transform={rot}
              />
            );
          }
          case 'ellipse': {
            const rot = el.rotate ? `rotate(${round2(el.rotate)} ${el.cx} ${el.cy})` : undefined;
            return (
              <ellipse
                key={idx}
                cx={el.cx}
                cy={el.cy}
                rx={el.rx}
                ry={el.ry}
                fill={el.fill ?? 'none'}
                fillOpacity={el.fillOpacity}
                stroke={el.stroke ?? 'none'}
                strokeWidth={el.strokeWidth ?? 0}
                strokeDasharray={el.dashArray}
                transform={rot}
              />
            );
          }
          case 'line': {
            const mStart =
              el.arrowStart && el.arrowStart !== 'none'
                ? `url(#${markerRefId(idPrefix, el.arrowStart, el.stroke, 'start')})`
                : undefined;
            const mEnd =
              el.arrowEnd && el.arrowEnd !== 'none'
                ? `url(#${markerRefId(idPrefix, el.arrowEnd, el.stroke, 'end')})`
                : undefined;
            return (
              <line
                key={idx}
                x1={el.x1}
                y1={el.y1}
                x2={el.x2}
                y2={el.y2}
                stroke={el.stroke}
                strokeWidth={el.strokeWidth}
                strokeLinecap="round"
                strokeDasharray={el.dashArray}
                markerStart={mStart}
                markerEnd={mEnd}
              />
            );
          }
          case 'polygon': {
            const ptsStr = el.points.map((p) => `${p.x},${p.y}`).join(' ');
            if (el.closed === false) {
              const strokeCol = el.stroke ?? '#000000';
              const mStart =
                el.arrowStart && el.arrowStart !== 'none'
                  ? `url(#${markerRefId(idPrefix, el.arrowStart, strokeCol, 'start')})`
                  : undefined;
              const mEnd =
                el.arrowEnd && el.arrowEnd !== 'none'
                  ? `url(#${markerRefId(idPrefix, el.arrowEnd, strokeCol, 'end')})`
                  : undefined;
              return (
                <polyline
                  key={idx}
                  points={ptsStr}
                  fill="none"
                  stroke={strokeCol}
                  strokeWidth={el.strokeWidth ?? 1}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={el.dashArray}
                  markerStart={mStart}
                  markerEnd={mEnd}
                />
              );
            }
            return (
              <polygon
                key={idx}
                points={ptsStr}
                fill={el.fill ?? 'none'}
                fillOpacity={el.fillOpacity}
                stroke={el.stroke ?? 'none'}
                strokeWidth={el.strokeWidth ?? 0}
                strokeLinejoin="round"
                strokeDasharray={el.dashArray}
              />
            );
          }
          case 'path': {
            return (
              <path
                key={idx}
                d={commandsToSvgD(el.commands)}
                fill={el.fill ?? 'none'}
                fillOpacity={el.fillOpacity}
                stroke={el.stroke ?? 'none'}
                strokeWidth={el.strokeWidth ?? 0}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={el.dashArray}
              />
            );
          }
          case 'text': {
            const lines = el.text.split('\n');
            const anchor = el.align === 'right' ? 'end' : el.align === 'left' ? 'start' : 'middle';
            const tx =
              el.align === 'right'
                ? round2(el.x + el.w - 4)
                : el.align === 'left'
                ? round2(el.x + 4)
                : round2(el.x + el.w / 2);
            const lineHeight = el.fontSize * 1.22;
            const blockH = lines.length * lineHeight;
            const startY =
              el.valign === 'top'
                ? el.y + el.fontSize
                : el.valign === 'bottom'
                ? el.y + el.h - blockH + el.fontSize * 0.85
                : el.y + (el.h - blockH) / 2 + el.fontSize * 0.88;
            const weight =
              el.fontWeight === 'bold' ? 700 : el.fontWeight === 'semibold' ? 600 : 400;
            return (
              <g key={idx}>
                {(el.bgFill || el.bgStroke) && (
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.w}
                    height={el.h}
                    rx={el.bgRx ?? 0}
                    fill={el.bgFill ?? 'none'}
                    fillOpacity={el.bgOpacity}
                    stroke={el.bgStroke ?? 'none'}
                    strokeWidth={el.bgStrokeWidth ?? 0}
                  />
                )}
                <text
                  fontFamily={
                    el.fontFamily || 'Inter, "Microsoft YaHei", "PingFang SC", Arial, sans-serif'
                  }
                  fontSize={el.fontSize}
                  fontWeight={weight}
                  fontStyle={el.fontStyle ?? 'normal'}
                  fill={el.color}
                  textAnchor={anchor}
                >
                  {lines.map((line, li) => (
                    <tspan key={li} x={tx} y={round2(startY + li * lineHeight)}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          }
        }
      })}
    </>
  );
};
