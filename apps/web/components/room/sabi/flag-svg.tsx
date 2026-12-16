"use client";

import { FLAG_RECIPES, type FlagLayer } from "@gamehub/sabi-data/flags";

function starPoints(cx: number, cy: number, r: number): string {
  const inner = r * 0.39;
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : inner;
    pts.push(
      `${(cx + rad * Math.cos(angle)).toFixed(2)},${(cy + rad * Math.sin(angle)).toFixed(2)}`,
    );
  }
  return pts.join(" ");
}

function renderLayer(layer: FlagLayer, key: number) {
  switch (layer.t) {
    case "bg":
      return <rect key={key} x="0" y="0" width="90" height="60" fill={layer.fill} />;
    case "h": {
      const weights = layer.w ?? layer.c.map(() => 60 / layer.c.length);
      const total = weights.reduce((a, b) => a + b, 0) || 60;
      let y = 0;
      return (
        <g key={key}>
          {layer.c.map((fill, i) => {
            const h = ((weights[i] ?? 0) / total) * 60;
            const curY = y;
            y += h;
            if (fill === "transparent") return null;
            return <rect key={i} x="0" y={curY} width="90" height={h + 0.15} fill={fill} />;
          })}
        </g>
      );
    }
    case "v": {
      const weights = layer.w ?? layer.c.map(() => 90 / layer.c.length);
      const total = weights.reduce((a, b) => a + b, 0) || 90;
      let x = 0;
      return (
        <g key={key}>
          {layer.c.map((fill, i) => {
            const w = ((weights[i] ?? 0) / total) * 90;
            const curX = x;
            x += w;
            if (fill === "transparent") return null;
            return <rect key={i} x={curX} y="0" width={w + 0.15} height="60" fill={fill} />;
          })}
        </g>
      );
    }
    case "canton":
      return (
        <rect
          key={key}
          x="0"
          y="0"
          width={layer.w ?? 36}
          height={layer.h ?? 30}
          fill={layer.fill}
        />
      );
    case "tri": {
      const pts = layer.side === "right" ? "90,0 45,30 90,60" : "0,0 45,30 0,60";
      return (
        <polygon
          key={key}
          points={pts}
          fill={layer.fill}
          stroke={layer.border}
          strokeWidth={layer.border ? 4.5 : 0}
        />
      );
    }
    case "circle":
      return <circle key={key} cx={layer.cx} cy={layer.cy} r={layer.r} fill={layer.fill} />;
    case "cross": {
      const cx = 45 + (layer.offset ?? 0);
      const cy = 30;
      const w = layer.w ?? 10;
      const bw = layer.bw ?? w + 6;
      return (
        <g key={key}>
          {layer.border ? (
            <>
              <rect x={cx - bw / 2} y="0" width={bw} height="60" fill={layer.border} />
              <rect x="0" y={cy - bw / 2} width="90" height={bw} fill={layer.border} />
            </>
          ) : null}
          <rect x={cx - w / 2} y="0" width={w} height="60" fill={layer.fill} />
          <rect x="0" y={cy - w / 2} width="90" height={w} fill={layer.fill} />
        </g>
      );
    }
    case "plus":
      return (
        <g key={key}>
          <rect x="39" y="13" width="12" height="34" fill={layer.fill} />
          <rect x="28" y="24" width="34" height="12" fill={layer.fill} />
        </g>
      );
    case "saltire": {
      const w = layer.w ?? 8;
      const bw = layer.bw ?? w + 5;
      return (
        <g key={key}>
          {layer.border ? (
            <>
              <line x1="0" y1="0" x2="90" y2="60" stroke={layer.border} strokeWidth={bw} />
              <line x1="90" y1="0" x2="0" y2="60" stroke={layer.border} strokeWidth={bw} />
            </>
          ) : null}
          <line x1="0" y1="0" x2="90" y2="60" stroke={layer.fill} strokeWidth={w} />
          <line x1="90" y1="0" x2="0" y2="60" stroke={layer.fill} strokeWidth={w} />
        </g>
      );
    }
    case "diag": {
      const w = layer.w ?? 12;
      const bw = layer.bw ?? w + 6;
      return (
        <g key={key}>
          {layer.border ? (
            <line x1="0" y1="60" x2="90" y2="0" stroke={layer.border} strokeWidth={bw} />
          ) : null}
          <line x1="0" y1="60" x2="90" y2="0" stroke={layer.fill} strokeWidth={w} />
        </g>
      );
    }
    case "star":
      return (
        <polygon key={key} points={starPoints(layer.cx, layer.cy, layer.r)} fill={layer.fill} />
      );
    case "diamond":
      return <polygon key={key} points="45,8 78,30 45,52 12,30" fill={layer.fill} />;
  }
}

/** Crisp CC0 pure-geometric country flag rendered in a 3:2 studio frame. */
export function FlagSvg({
  code,
  className = "w-44 sm:w-52",
}: {
  code: string;
  className?: string;
}) {
  const layers = FLAG_RECIPES[code.toUpperCase()];
  if (!layers) return null;
  return (
    <div
      className={`overflow-hidden rounded-[14px] border border-line-edge bg-surface shadow-sm ring-1 ring-ink/5 ${className}`}
    >
      <svg
        viewBox="0 0 90 60"
        className="block aspect-[3/2] w-full"
        role="img"
        aria-label="Country flag"
      >
        {layers.map((layer, idx) => renderLayer(layer, idx))}
      </svg>
    </div>
  );
}
