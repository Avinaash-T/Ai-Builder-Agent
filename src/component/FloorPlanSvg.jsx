import { useId, useRef } from "react";

const ZONE_FILLS = {
  living: "#FFFFFF",
  kitchen: "rgba(168, 201, 184, 0.34)",
  dining: "rgba(168, 201, 184, 0.22)",
  bedroom: "rgba(245, 240, 229, 0.92)",
  bathroom: "rgba(112, 92, 104, 0.14)",
  utility: "rgba(112, 92, 104, 0.10)",
  outdoor: "rgba(168, 201, 184, 0.45)",
  circulation: "#FBF8F2",
};

function getZoneFill(zone) {
  const key = String(zone || "").toLowerCase();
  for (const [match, color] of Object.entries(ZONE_FILLS)) {
    if (key.includes(match)) return color;
  }
  return "#FFFFFF";
}

function renderDoorMarker(room, door, scale, offsetX, offsetY, idx) {
  const rx = offsetX + room.x * scale;
  const ry = offsetY + room.y * scale;
  const rw = room.width * scale;
  const rh = room.height * scale;
  const ratio = Math.min(Math.max(Number(door.offsetRatio) || 0.5, 0.12), 0.88);
  const doorSize = Math.max(10, Math.min(20, Math.min(rw, rh) * 0.28));

  let x1;
  let y1;
  let x2;
  let y2;
  let arcPath;

  if (door.wall === "top" || door.wall === "bottom") {
    const cx = rx + rw * ratio;
    const cy = door.wall === "top" ? ry : ry + rh;
    x1 = cx - doorSize / 2;
    x2 = cx + doorSize / 2;
    y1 = cy;
    y2 = cy;
    const swingY = door.wall === "top" ? cy + doorSize : cy - doorSize;
    arcPath = `M ${x1} ${cy} Q ${x1} ${swingY} ${x2} ${cy}`;
  } else {
    const cx = door.wall === "left" ? rx : rx + rw;
    const cy = ry + rh * ratio;
    x1 = cx;
    x2 = cx;
    y1 = cy - doorSize / 2;
    y2 = cy + doorSize / 2;
    const swingX = door.wall === "left" ? cx + doorSize : cx - doorSize;
    arcPath = `M ${cx} ${y1} Q ${swingX} ${y1} ${cx} ${y2}`;
  }

  return (
    <g key={`door-${idx}`}>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="#F5F0E5"
        strokeWidth="3.5"
      />
      <path
        d={arcPath}
        fill="none"
        stroke="#D66F80"
        strokeWidth="1.6"
        strokeDasharray="3 2"
      />
    </g>
  );
}

function renderWindowMarker(room, win, scale, offsetX, offsetY, idx) {
  const rx = offsetX + room.x * scale;
  const ry = offsetY + room.y * scale;
  const rw = room.width * scale;
  const rh = room.height * scale;
  const ratio = Math.min(Math.max(Number(win.offsetRatio) || 0.5, 0.14), 0.86);
  const winLen = Math.max(14, Math.min(28, Math.min(rw, rh) * 0.35));

  if (win.wall === "top" || win.wall === "bottom") {
    const cx = rx + rw * ratio;
    const cy = win.wall === "top" ? ry : ry + rh;
    return (
      <g key={`win-${idx}`}>
        <line
          x1={cx - winLen / 2}
          y1={cy}
          x2={cx + winLen / 2}
          y2={cy}
          stroke="#FFFFFF"
          strokeWidth="4"
        />
        <line
          x1={cx - winLen / 2}
          y1={cy - 1.5}
          x2={cx + winLen / 2}
          y2={cy - 1.5}
          stroke="#705C68"
          strokeWidth="1.5"
        />
        <line
          x1={cx - winLen / 2}
          y1={cy + 1.5}
          x2={cx + winLen / 2}
          y2={cy + 1.5}
          stroke="#705C68"
          strokeWidth="1.5"
        />
      </g>
    );
  }

  const cx = win.wall === "left" ? rx : rx + rw;
  const cy = ry + rh * ratio;
  return (
    <g key={`win-${idx}`}>
      <line
        x1={cx}
        y1={cy - winLen / 2}
        x2={cx}
        y2={cy + winLen / 2}
        stroke="#FFFFFF"
        strokeWidth="4"
      />
      <line
        x1={cx - 1.5}
        y1={cy - winLen / 2}
        x2={cx - 1.5}
        y2={cy + winLen / 2}
        stroke="#705C68"
        strokeWidth="1.5"
      />
      <line
        x1={cx + 1.5}
        y1={cy - winLen / 2}
        x2={cx + 1.5}
        y2={cy + winLen / 2}
        stroke="#705C68"
        strokeWidth="1.5"
      />
    </g>
  );
}

function FloorPlanSvg({ outline }) {
  const svgRef = useRef(null);
  const patternId = useId().replace(/:/g, "");

  if (!outline || !Array.isArray(outline.rooms) || outline.rooms.length === 0) {
    return (
      <div className="ai-plan-empty">
        No structured 2D room outline is attached to this recommendation.
      </div>
    );
  }

  const viewW = 760;
  const viewH = 520;
  const pad = 44;
  const maxDrawW = viewW - pad * 2;
  const maxDrawH = viewH - pad * 2 - 24;

  const cw = Math.max(Number(outline.canvasWidth) || 40, 1);
  const ch = Math.max(Number(outline.canvasHeight) || 30, 1);
  const scale = Math.min(maxDrawW / cw, maxDrawH / ch);

  const planW = cw * scale;
  const planH = ch * scale;
  const offsetX = (viewW - planW) / 2;
  const offsetY = (viewH - planH - 18) / 2;

  const handleDownloadSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgRef.current);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(outline.title || "build-knot-plan")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="ai-plan-wrapper">
      <div className="ai-plan-toolbar">
        <div>
          <h3>{outline.title || "Conceptual 2D Outline"}</h3>
          <span className="ai-plan-meta">
            {outline.canvasWidth} × {outline.canvasHeight} {outline.unit || "ft"} ·{" "}
            {outline.orientation || "North-up orientation"}
          </span>
        </div>

        <button
          type="button"
          className="ai-secondary-btn"
          onClick={handleDownloadSvg}
        >
          Download SVG Plan
        </button>
      </div>

      <div className="ai-plan-canvas-box">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${viewW} ${viewH}`}
          className="ai-plan-svg"
          role="img"
          aria-label={outline.title || "Conceptual 2D architectural floor plan"}
        >
          <defs>
            <pattern
              id={`grid-${patternId}`}
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="rgba(41, 39, 39, 0.05)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width={viewW} height={viewH} fill="#F5F0E5" rx="12" />
          <rect width={viewW} height={viewH} fill={`url(#grid-${patternId})`} rx="12" />

          {/* Outer footprint */}
          <rect
            x={offsetX}
            y={offsetY}
            width={planW}
            height={planH}
            fill="#FFFFFF"
            stroke="#292727"
            strokeWidth="3"
          />

          {/* Rooms */}
          {outline.rooms.map((room, idx) => {
            const rx = offsetX + room.x * scale;
            const ry = offsetY + room.y * scale;
            const rw = room.width * scale;
            const rh = room.height * scale;
            const fontSize = Math.max(9.5, Math.min(13, Math.min(rw, rh) * 0.14));

            return (
              <g key={`${room.name}-${idx}`}>
                <rect
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  fill={getZoneFill(room.zone)}
                  stroke="#292727"
                  strokeWidth="1.75"
                />

                {Array.isArray(room.windows) &&
                  room.windows.map((w, wIdx) =>
                    renderWindowMarker(room, w, scale, offsetX, offsetY, wIdx)
                  )}

                {Array.isArray(room.doors) &&
                  room.doors.map((d, dIdx) =>
                    renderDoorMarker(room, d, scale, offsetX, offsetY, dIdx)
                  )}

                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 - 4}
                  textAnchor="middle"
                  fill="#292727"
                  fontSize={fontSize}
                  fontWeight="700"
                  fontFamily="Inter, sans-serif"
                >
                  {room.name}
                </text>
                <text
                  x={rx + rw / 2}
                  y={ry + rh / 2 + fontSize + 1}
                  textAnchor="middle"
                  fill="#705C68"
                  fontSize={Math.max(8.5, fontSize - 2)}
                  fontWeight="500"
                  fontFamily="Inter, sans-serif"
                >
                  {room.dimensionsLabel}
                </text>
              </g>
            );
          })}

          {/* Legend */}
          <g transform={`translate(${offsetX}, ${viewH - 22})`}>
            <line x1="0" y1="0" x2="18" y2="0" stroke="#D66F80" strokeWidth="2" strokeDasharray="3 2" />
            <text x="24" y="4" fill="#292727" fontSize="10.5" fontFamily="Inter, sans-serif">
              Door Swing
            </text>

            <line x1="108" y1="-2" x2="128" y2="-2" stroke="#705C68" strokeWidth="1.5" />
            <line x1="108" y1="2" x2="128" y2="2" stroke="#705C68" strokeWidth="1.5" />
            <text x="134" y="4" fill="#292727" fontSize="10.5" fontFamily="Inter, sans-serif">
              Window Opening
            </text>

            <text
              x={planW}
              y="4"
              textAnchor="end"
              fill="#705C68"
              fontSize="10.5"
              fontFamily="Inter, sans-serif"
            >
              Conceptual 2D Layout — Not a Certified Drawing
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}

export default FloorPlanSvg;
