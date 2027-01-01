import { Tooltip } from "@mui/material";
import { useState } from "react";

import { numberFormat } from "../../../utils/formatters";

export const Sparkline = ({
  values,
  dates,
  id,
}: {
  values: (number | null)[];
  dates: string[];
  id: string;
}) => {
  const [index, setIndex] = useState<number>();
  const sample = index === undefined ? null : values[index];
  const title =
    index === undefined
      ? ""
      : dates[index] + " · " + (sample == null ? "No data" : numberFormat.format(sample));

  const samples = values.filter((v) => v !== null);
  const low = Math.min(...samples),
    high = Math.max(...samples);
  const segments: { x: number; y: number }[][] = [];
  for (const [index, value] of values.entries()) {
    if (value === null) continue;
    if (values[index - 1] == null) segments.push([]);
    segments.at(-1)!.push({
      x: (index * 200) / Math.max(1, values.length - 1),
      y: high === low ? 19 : 35 - ((value - low) * 31) / (high - low),
    });
  }
  return (
    <Tooltip title={title} followCursor disableInteractive>
      <svg
        onPointerMove={(e) => {
          const { left, width } = e.currentTarget.getBoundingClientRect();
          const fraction = (((e.clientX - left) / width) * 208 - 4) / 200;
          setIndex(Math.round(Math.min(1, Math.max(0, fraction)) * (values.length - 1)));
        }}
        onPointerLeave={() => setIndex(undefined)}
        viewBox="-4 0 208 43"
        preserveAspectRatio="none"
        width="100%"
        height="44"
        role="img"
        aria-label={values.length + "-day trend"}
        style={{ display: "block" }}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".23" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {segments.map((points, i) => {
          const first = points[0],
            last = points.at(-1)!;
          const path = "M" + points.map(({ x, y }) => x.toFixed(1) + " " + y.toFixed(1)).join(" L");
          return (
            <g key={first.x}>
              <path d={path + " V43 H" + first.x + " Z"} fill={"url(#" + id + ")"} />
              <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {(points.length === 1 || i === segments.length - 1) && (
                <circle cx={last.x} cy={last.y} r="3" fill="currentColor" />
              )}
            </g>
          );
        })}
      </svg>
    </Tooltip>
  );
};
