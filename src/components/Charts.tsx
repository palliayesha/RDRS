import { useState } from 'react';
import type { RiskLevel } from '../types/rdrs';

export interface TimeSeriesPoint {
  bucket: string;
  normal: number;
  suspicious: number;
}

export function ActivityBarChart({ data }: { data: TimeSeriesPoint[] }) {
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null);

  const maxVal = Math.max(
    2,
    ...data.map((d) => Math.max(d.normal, d.suspicious))
  );
  const yTicks = [0, Math.ceil(maxVal / 2), maxVal];
  const uniqueTicks = Array.from(new Set(yTicks)).sort((a, b) => a - b);

  const width = 560;
  const height = 220;
  const padLeft = 34;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 34;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const slotW = data.length > 0 ? chartW / data.length : chartW;
  const barW = Math.min(22, Math.max(10, slotW * 0.28));
  const gap = 4;

  const activePoint = data.find((d) => d.bucket === hoveredBucket) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-5 text-xs text-[#A4B8D3]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#22D3EE]" aria-hidden="true" />
            Normal activity
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#FB923C]" aria-hidden="true" />
            Suspicious activity
          </span>
        </div>
        <div className="font-mono text-xs text-[#849BB8] tabular-nums min-h-[1rem]">
          {activePoint
            ? `${activePoint.bucket} · ${activePoint.normal} normal · ${activePoint.suspicious} suspicious`
            : 'Hover a time slot for counts'}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-56 w-full min-w-[340px]"
          role="img"
          aria-label="Bar chart comparing simulated normal and suspicious file events over time"
        >
          {uniqueTicks.map((tick) => {
            const y = padTop + chartH - (tick / maxVal) * chartH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#1E2E4A"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '3 4'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#849BB8"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const centerX = padLeft + slotW * idx + slotW / 2;
            const normalH = (d.normal / maxVal) * chartH;
            const suspiciousH = (d.suspicious / maxVal) * chartH;
            const isHovered = hoveredBucket === d.bucket;

            return (
              <g
                key={d.bucket}
                onMouseEnter={() => setHoveredBucket(d.bucket)}
                onMouseLeave={() => setHoveredBucket(null)}
                className="cursor-default"
              >
                <rect
                  x={padLeft + slotW * idx}
                  y={padTop}
                  width={slotW}
                  height={chartH + padBottom}
                  fill={isHovered ? '#16223B' : 'transparent'}
                  opacity={isHovered ? 0.55 : 0}
                  rx="4"
                />
                <rect
                  x={centerX - barW - gap / 2}
                  y={padTop + chartH - normalH}
                  width={barW}
                  height={Math.max(0, normalH)}
                  fill="#22D3EE"
                  opacity={hoveredBucket && !isHovered ? 0.55 : 0.92}
                  rx="2"
                />
                <rect
                  x={centerX + gap / 2}
                  y={padTop + chartH - suspiciousH}
                  width={barW}
                  height={Math.max(0, suspiciousH)}
                  fill="#FB923C"
                  opacity={hoveredBucket && !isHovered ? 0.55 : 0.95}
                  rx="2"
                />
                <text
                  x={centerX}
                  y={height - 10}
                  textAnchor="middle"
                  fill={isHovered ? '#E8F1FA' : '#849BB8'}
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {d.bucket}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export interface RiskSlice {
  level: RiskLevel;
  count: number;
  color: string;
}

export function RiskDonutChart({ slices }: { slices: RiskSlice[] }) {
  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const size = 176;
  const center = size / 2;
  const radius = 64;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative shrink-0">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label="Donut chart showing event distribution by risk level"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#16223B"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            slices.map((slice) => {
              if (slice.count === 0) return null;
              const fraction = slice.count / total;
              const dashLength = fraction * circumference;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += dashLength;
              return (
                <circle
                  key={slice.level}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${Math.max(1, dashLength - 2)} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${center} ${center})`}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-mono text-2xl font-semibold text-[#E8F1FA] tabular-nums">
            {total}
          </span>
          <span className="text-xs text-[#849BB8]">events</span>
        </div>
      </div>

      <div className="w-full space-y-3">
        {slices.map((slice) => {
          const pct = total > 0 ? Math.round((slice.count / total) * 100) : 0;
          return (
            <div
              key={slice.level}
              className="flex items-center justify-between gap-4 border-b border-[#1E2E4A]/70 pb-2 last:border-b-0 last:pb-0"
            >
              <div className="flex items-center gap-2.5 text-sm text-[#E8F1FA]">
                <span
                  className="h-2.5 w-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span>{slice.level} risk</span>
              </div>
              <div className="font-mono text-xs text-[#A4B8D3] tabular-nums">
                {slice.count}
                <span className="text-[#849BB8] ml-2">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ByteDistributionChart({ buckets }: { buckets: number[] }) {
  const maxPct = Math.max(8, ...buckets);
  const width = 560;
  const height = 160;
  const padLeft = 36;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const slotW = chartW / 16;
  const barW = slotW * 0.68;
  const uniformLineY = padTop + chartH - (6.25 / maxPct) * chartH;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full min-w-[340px]"
        role="img"
        aria-label="Histogram of byte value distribution across 16 hexadecimal ranges"
      >
        <line
          x1={padLeft}
          y1={padTop + chartH}
          x2={width - padRight}
          y2={padTop + chartH}
          stroke="#1E2E4A"
          strokeWidth="1"
        />
        <line
          x1={padLeft}
          y1={uniformLineY}
          x2={width - padRight}
          y2={uniformLineY}
          stroke="#7DD3FC"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity="0.7"
        />
        <text
          x={padLeft - 6}
          y={uniformLineY + 3}
          textAnchor="end"
          fill="#7DD3FC"
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
        >
          6.3%
        </text>
        <text
          x={padLeft - 6}
          y={padTop + chartH + 3}
          textAnchor="end"
          fill="#849BB8"
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
        >
          0%
        </text>

        {buckets.map((pct, i) => {
          const barH = (pct / maxPct) * chartH;
          const x = padLeft + i * slotW + (slotW - barW) / 2;
          const hexLabel = `${i.toString(16).toUpperCase()}x`;
          return (
            <g key={hexLabel}>
              <rect
                x={x}
                y={padTop + chartH - barH}
                width={barW}
                height={Math.max(1, barH)}
                fill={pct > 0 ? '#22D3EE' : '#1E2E4A'}
                opacity={pct > 0 ? 0.85 : 0.4}
                rx="2"
              >
                <title>{`Range 0x${i.toString(16).toUpperCase()}0–0x${i.toString(16).toUpperCase()}F: ${pct}%`}</title>
              </rect>
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                fill="#849BB8"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {hexLabel}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-xs text-[#849BB8]">
        Dashed line (6.25%) marks a perfectly uniform random distribution. Encrypted data stays close to this line; plain text spikes in ASCII ranges (<span className="font-mono">2x–7x</span>).
      </p>
    </div>
  );
}
