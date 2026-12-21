import {
  ALNILAM_COORDINATES,
  projectBeltStars,
  type BeltStarId,
  type ProjectedStar,
} from "@/lib/orionBelt";

type OrionsBeltMarkProps = {
  variant?: "emblem" | "plate";
  markId: string;
  className?: string;
};

type Point = { x: number; y: number };

const VIEW = {
  emblem: {
    width: 168,
    height: 100,
    padX: 22,
    padY: 18,
    showLabels: false,
    framed: true,
  },
  plate: {
    width: 360,
    height: 228,
    padX: 48,
    padY: 46,
    showLabels: true,
    framed: true,
  },
} as const;

function assertNever(value: never): never {
  throw new Error(`Unhandled belt star: ${String(value)}`);
}

function variantScale(variant: keyof typeof VIEW): number {
  switch (variant) {
    case "emblem":
      return 1.2;
    case "plate":
      return 1.85;
    default:
      return assertNever(variant);
  }
}

function coreRadius(id: BeltStarId, variant: keyof typeof VIEW): number {
  const scale = variantScale(variant);
  switch (id) {
    case "alnilam":
      return 2.7 * scale;
    case "alnitak":
      return 2.05 * scale;
    case "mintaka":
      return 1.75 * scale;
    default:
      return assertNever(id);
  }
}

function projectToView(
  stars: ProjectedStar[],
  variant: keyof typeof VIEW,
): Record<BeltStarId, Point> {
  const { width, height, padX, padY } = VIEW[variant];
  const east = stars.map((star) => star.eastDeg);
  const north = stars.map((star) => star.northDeg);
  const minEast = Math.min(...east);
  const maxEast = Math.max(...east);
  const minNorth = Math.min(...north);
  const maxNorth = Math.max(...north);
  const spanX = Math.max(maxEast - minEast, 0.001);
  const spanY = Math.max(maxNorth - minNorth, 0.001);
  const scale = Math.min((width - padX * 2) / spanX, (height - padY * 2) / spanY);
  const originX = width / 2;
  const originY = height / 2 - (variant === "plate" ? 6 : 0);
  switch (variant) {
    case "emblem":
    case "plate":
      break;
    default:
      return assertNever(variant);
  }

  const points = {} as Record<BeltStarId, Point>;
  for (const star of stars) {
    points[star.id] = {
      // Sky chart: east to the left, north up.
      x: originX - star.eastDeg * scale,
      y: originY - star.northDeg * scale,
    };
  }
  return points;
}

function spikePath(cx: number, cy: number, length: number, waist: number): string {
  return [
    `M ${cx} ${cy - length}`,
    `L ${cx + waist} ${cy}`,
    `L ${cx} ${cy + length}`,
    `L ${cx - waist} ${cy}`,
    "Z",
    `M ${cx - length} ${cy}`,
    `L ${cx} ${cy - waist}`,
    `L ${cx + length} ${cy}`,
    `L ${cx} ${cy + waist}`,
    "Z",
  ].join(" ");
}

function diagonalSpikePath(
  cx: number,
  cy: number,
  length: number,
  waist: number,
): string {
  const d = length / Math.SQRT2;
  const w = waist / Math.SQRT2;
  return [
    `M ${cx - d} ${cy - d}`,
    `L ${cx + w} ${cy - w}`,
    `L ${cx + d} ${cy + d}`,
    `L ${cx - w} ${cy + w}`,
    "Z",
    `M ${cx + d} ${cy - d}`,
    `L ${cx + w} ${cy + w}`,
    `L ${cx - d} ${cy + d}`,
    `L ${cx - w} ${cy - w}`,
    "Z",
  ].join(" ");
}

export function OrionsBeltMark({
  variant = "emblem",
  markId,
  className = "",
}: OrionsBeltMarkProps) {
  const stars = projectBeltStars();
  const points = projectToView(stars, variant);
  const { width, height, showLabels, framed } = VIEW[variant];
  const mintaka = points.mintaka;
  const alnilam = points.alnilam;
  const alnitak = points.alnitak;

  const axisX = alnitak.x - alnilam.x;
  const axisY = alnitak.y - alnilam.y;
  const axisLen = Math.hypot(axisX, axisY) || 1;
  const ux = axisX / axisLen;
  const uy = axisY / axisLen;
  const extend = variant === "plate" ? 20 : 12;
  const mintakaDist = Math.hypot(mintaka.x - alnilam.x, mintaka.y - alnilam.y);
  const lineStart = {
    x: alnilam.x - ux * (mintakaDist + extend),
    y: alnilam.y - uy * (mintakaDist + extend),
  };
  const lineEnd = {
    x: alnitak.x + ux * extend,
    y: alnitak.y + uy * extend,
  };

  const spikeLength = variant === "emblem" ? 14 : 24;
  const spikeWaist = variant === "emblem" ? 0.8 : 1.15;
  const diagLength = spikeLength * 0.4;
  const coreGrad = `${markId}-alnilam-core`;
  const spikeGrad = `${markId}-alnilam-spike`;
  const chamfer = variant === "plate" ? 14 : 8;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label={`Orion's Belt in sky-chart orientation: Mintaka upper right, Alnilam at center, Alnitak lower left. Alnilam ${ALNILAM_COORDINATES.label}.`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={coreGrad} cx="38%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#FFF6DC" />
          <stop offset="42%" stopColor="#FFC27A" />
          <stop offset="100%" stopColor="#FF3B00" />
        </radialGradient>
        <radialGradient id={spikeGrad} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE7BE" stopOpacity="1" />
          <stop offset="55%" stopColor="#FF8A3D" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FF3B00" stopOpacity="0" />
        </radialGradient>
      </defs>

      {framed ? (
        <path
          d={`M ${chamfer} 1 H ${width - chamfer} L ${width - 1} ${chamfer} V ${height - chamfer} L ${width - chamfer} ${height - 1} H ${chamfer} L 1 ${height - chamfer} V ${chamfer} Z`}
          fill="rgba(3,5,10,0.78)"
          stroke="rgba(0,229,255,0.22)"
          strokeWidth="1"
        />
      ) : null}

      <line
        x1={lineStart.x}
        y1={lineStart.y}
        x2={lineEnd.x}
        y2={lineEnd.y}
        stroke="rgba(244,246,249,0.34)"
        strokeWidth={1}
      />

      {stars.map((star) => {
        const point = points[star.id];
        const radius = coreRadius(star.id, variant);
        switch (star.id) {
          case "alnilam":
            return (
              <g key={star.id}>
                <path
                  d={diagonalSpikePath(point.x, point.y, diagLength, spikeWaist * 0.7)}
                  fill="#FF3B00"
                  opacity="0.45"
                />
                <path
                  d={spikePath(point.x, point.y, spikeLength, spikeWaist)}
                  fill={`url(#${spikeGrad})`}
                />
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={radius + 2.1}
                  fill="none"
                  stroke="#FF3B00"
                  strokeWidth={0.9}
                />
                <circle cx={point.x} cy={point.y} r={radius} fill={`url(#${coreGrad})`} />
              </g>
            );
          case "mintaka":
          case "alnitak":
            return (
              <circle
                key={star.id}
                cx={point.x}
                cy={point.y}
                r={radius}
                fill="#F4F6F9"
                opacity={star.id === "mintaka" ? 0.88 : 0.96}
              />
            );
          default:
            return assertNever(star.id);
        }
      })}

      {showLabels ? (
        <g
          fill="#8AA4B8"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fontSize="9"
          letterSpacing="1.5"
        >
          <text x={mintaka.x - 10} y={mintaka.y - 10} textAnchor="end">
            δ ORI · MINTAKA
          </text>
          <text x={alnilam.x} y={alnilam.y + 36} textAnchor="middle" fill="#FF3B00">
            ε ORI · ALNILAM
          </text>
          <text x={alnitak.x + 10} y={alnitak.y + 4} textAnchor="start">
            ζ ORI · ALNITAK
          </text>
        </g>
      ) : null}
    </svg>
  );
}