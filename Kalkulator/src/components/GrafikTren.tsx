import { useState } from 'react';

interface GrafikTrenProps {
  rataPerSemester: (number | null)[];
  target: number;
  jumlahSemester: number;
}

export function GrafikTren({
  rataPerSemester,
  target,
  jumlahSemester,
}: GrafikTrenProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const width = 460;
  const height = 220;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 34;

  const validValues = rataPerSemester
    .slice(0, jumlahSemester)
    .filter((v): v is number => v !== null);

  if (validValues.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-[var(--border)] bg-[var(--bg-page)]/60 px-4 py-10 text-center">
        <p className="text-sm font-medium text-[var(--ink-primary)]">
          Grafik tren belum tersedia
        </p>
        <p className="mt-1 text-xs text-[var(--ink-muted)] leading-relaxed">
          Isi minimal satu nilai semester di tabel rapor untuk menampilkan
          perkembangan rata-rata dari S1 hingga S{jumlahSemester}.
        </p>
      </div>
    );
  }

  const minVal = Math.max(
    50,
    Math.floor(Math.min(...validValues, target, 75) - 4)
  );
  const maxVal = Math.min(
    100,
    Math.ceil(Math.max(...validValues, target, 95) + 2)
  );
  const range = Math.max(1, maxVal - minVal);

  const getX = (i: number) =>
    padLeft +
    (i * (width - padLeft - padRight)) / Math.max(1, jumlahSemester - 1);
  const getY = (val: number) =>
    padTop + ((maxVal - val) / range) * (height - padTop - padBottom);

  const points = rataPerSemester
    .slice(0, jumlahSemester)
    .map((val, i) =>
      val !== null ? { x: getX(i), y: getY(val), val, i } : null
    )
    .filter(
      (p): p is { x: number; y: number; val: number; i: number } => p !== null
    );

  const pathD = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');

  const baselineY = height - padBottom;
  const areaD =
    points.length > 1
      ? `${pathD} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
      : '';

  const targetY = getY(Math.min(maxVal, Math.max(minVal, target)));
  const gridTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];

  const activePoint =
    activeIndex !== null
      ? points.find((p) => p.i === activeIndex) ?? null
      : null;

  const prevPoint =
    activePoint !== null
      ? points.find((p) => p.i === activePoint.i - 1) ?? null
      : null;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`Grafik tren rata-rata nilai rapor dari Semester 1 hingga Semester ${jumlahSemester}`}
      >
        {gridTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--ink-muted)"
                className="tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaD && (
          <path d={areaD} fill="var(--accent)" fillOpacity="0.08" />
        )}

        <line
          x1={padLeft}
          y1={targetY}
          x2={width - padRight}
          y2={targetY}
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={width - padRight}
          y={targetY - 7}
          textAnchor="end"
          fontSize="11"
          fontWeight="600"
          fill="var(--accent)"
          className="tabular-nums"
        >
          Ref. {target.toFixed(1)}
        </text>

        {points.length > 1 && (
          <path
            d={pathD}
            fill="none"
            stroke="var(--ink-primary)"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {points.map((p) => {
          const isActive = activeIndex === p.i;
          return (
            <g
              key={p.i}
              onMouseEnter={() => setActiveIndex(p.i)}
              onMouseLeave={() => setActiveIndex(null)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? 6 : 4.5}
                fill={isActive ? 'var(--accent)' : 'var(--bg-sheet)'}
                stroke={isActive ? 'var(--accent)' : 'var(--ink-primary)'}
                strokeWidth="2.2"
              />
              <text
                x={p.x}
                y={p.y - 11}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={isActive ? 'var(--accent)' : 'var(--ink-primary)'}
                className="tabular-nums"
              >
                {p.val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {Array.from({ length: jumlahSemester }).map((_, i) => (
          <text
            key={i}
            x={getX(i)}
            y={height - 10}
            textAnchor="middle"
            fontSize="11"
            fontWeight="500"
            fill="var(--ink-muted)"
            className="tabular-nums"
          >
            S{i + 1}
          </text>
        ))}
      </svg>

      <div className="mt-2 min-h-[20px] text-xs text-[var(--ink-muted)] tabular-nums">
        {activePoint ? (
          <span>
            <strong className="text-[var(--ink-primary)]">
              Semester {activePoint.i + 1}: {activePoint.val.toFixed(2)}
            </strong>
            {prevPoint && (
              <span>
                {' '}
                (
                {activePoint.val - prevPoint.val >= 0 ? '+' : ''}
                {(activePoint.val - prevPoint.val).toFixed(2)} dari S
                {prevPoint.i + 1})
              </span>
            )}
          </span>
        ) : (
          <span>Arahkan kursor ke titik semester untuk melihat rincian.</span>
        )}
      </div>
    </div>
  );
}
