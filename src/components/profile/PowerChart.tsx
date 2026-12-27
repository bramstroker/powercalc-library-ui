import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import type { DownloadLink } from "../../api/profileDetails.api";
import { colorModeLabel } from "../../utils/profilePresentation";

import { envelope, parseCurves, type Curve } from "./curves";

const ordered = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);
const nearest = (values: number[], value: number) => {
  return values.reduce((best, n) => (Math.abs(n - value) < Math.abs(best - value) ? n : best));
};

const Axis = ({
  name,
  values,
  value,
  unit,
  change,
}: {
  name: string;
  values: number[];
  value: number;
  unit: string;
  change: (point: number) => void;
}) => {
  if (values.length < 2) return null;
  const index = values.indexOf(value);
  return (
    <label>
      {name}
      <output>
        {Math.round(value)}
        {unit}
      </output>
      <input
        aria-label={name}
        type="range"
        min={0}
        max={values.length - 1}
        value={index}
        aria-valuetext={Math.round(value) + unit}
        onChange={(e) => change(values[e.target.valueAsNumber])}
      />
    </label>
  );
};

export const PowerChart = ({
  curves,
  axis = "Brightness",
  children,
}: {
  curves: Curve[];
  axis?: string;
  children?: React.ReactNode;
}) => {
  const [position, setPosition] = useState(75);
  const [temperature, setTemperature] = useState(2700);
  const [color, setColor] = useState(240);
  const [sat, setSat] = useState(100);
  const [effect, setEffect] = useState(0);
  const range = useMemo(() => envelope(curves), [curves]);
  const temperatures = ordered(curves.flatMap((c) => c.kelvin ?? []));
  const hues = ordered(curves.flatMap((c) => c.hue ?? []));
  const kelvin = temperatures.length ? nearest(temperatures, temperature) : undefined;
  const hue = hues.length ? nearest(hues, color) : undefined;
  const saturations = ordered(curves.flatMap((c) => (c.hue === hue ? (c.saturation ?? []) : [])));
  const saturation = saturations.length ? nearest(saturations, sat) : undefined;
  const effects = curves.length > 1 && kelvin == null && hue == null;
  const curve = effects
    ? curves[effect]
    : curves.find((c) => c.kelvin === kelvin && c.hue === hue && c.saturation === saturation);
  if (!curve || range.length < 2) return null;
  const levels = curve.samples.map((p) => p.level);
  const level = nearest(levels, position);
  const point = curve.samples[levels.indexOf(level)];
  const peak = Math.max(...range.map((p) => p.max));
  const step = Math.pow(10, Math.floor(Math.log10(peak || 1)));
  const top = Math.max(step, Math.ceil(peak / step) * step);
  const start = Math.min(0, range[0].level);
  const end = Math.max(100, range[range.length - 1].level);
  const x = (value: number) => ((value - start) / (end - start)) * 100;
  const y = (value: number) => 100 - (value / top) * 100;
  const band = range
    .map((p) => x(p.level) + "," + y(p.max))
    .concat([...range].reverse().map((p) => x(p.level) + "," + y(p.min)))
    .join(" ");
  const series = curve.samples.map((p) => x(p.level) + "," + y(p.watts)).join(" ");
  const pct = Math.round(level) + "%";
  return (
    <section className="pc-chart">
      <div className="pc-line">
        <h2>Power by {axis.toLowerCase()}</h2>
        {children}
      </div>
      {curves.length > 1 && (
        <div className="pc-legend">
          <span>Selected setting</span>
          <span>Range across settings</span>
        </div>
      )}
      <div
        className="pc-canvas"
        role="img"
        aria-label={axis + " " + pct + ", " + point.watts + " W, " + curve.name}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const r = e.currentTarget.getBoundingClientRect();
          setPosition(start + ((end - start) * (e.clientX - r.left)) / r.width);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            const r = e.currentTarget.getBoundingClientRect();
            setPosition(start + ((end - start) * (e.clientX - r.left)) / r.width);
          }
        }}
      >
        {[0, 1, 2, 3, 4].map((tick) => (
          <span className="pc-grid" key={tick} style={{ bottom: tick * 25 + "%" }}>
            <span>{Number(((top * tick) / 4).toPrecision(3))} W</span>
          </span>
        ))}
        {[0, 25, 50, 75, 100].map((tick) => (
          <span key={tick} className="pc-axis" style={{ left: x(tick) + "%" }}>
            {tick}%
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {curves.length > 1 && <polygon points={band} fill="currentColor" opacity=".16" />}
          <polyline
            stroke="currentColor"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            fill="none"
            points={series}
          />
        </svg>
        <div
          className="pc-marker"
          style={{ left: x(level) + "%", height: y(0) - y(point.watts) + "%" }}
        >
          <span style={{ transform: "translateX(-" + x(level) + "%)" }}>{point.watts} W</span>
        </div>
      </div>
      <div className="pc-controls">
        <Axis name={axis} values={levels} value={level} change={setPosition} unit="%" />
        {kelvin != null && (
          <Axis
            name="Color temperature"
            values={temperatures}
            value={kelvin}
            change={setTemperature}
            unit=" K"
          />
        )}
        {hue != null && <Axis name="Hue" values={hues} value={hue} change={setColor} unit="°" />}
        {saturation != null && (
          <Axis
            name="Saturation"
            values={saturations}
            value={saturation}
            change={setSat}
            unit="%"
          />
        )}
        {effects && (
          <label>
            Effect{" "}
            <select value={effect} onChange={(e) => setEffect(Number(e.target.value))}>
              {curves.map((c, i) => (
                <option key={c.name} value={i}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="pc-readout" aria-live="polite">
        <strong>{point.watts} W</strong> at {pct}
        {curves.length > 1 ? " · " + curve.name : ""}
      </div>
    </section>
  );
};

const loadCurves = async (file: DownloadLink, signal: AbortSignal) => {
  const response = await fetch(file.url, { signal });
  if (!response.ok) throw new Error("Unable to load power measurements");
  const text =
    file.path.endsWith(".gz") && response.body
      ? await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).text()
      : await response.text();
  return parseCurves(text);
};

export const LightChart = ({ files }: { files: DownloadLink[] }) => {
  const modes = ["color_temp", "hs", "brightness", "effect"].flatMap((mode) => {
    const file =
      (typeof DecompressionStream === "function"
        ? files.find((f) => f.path === mode + ".csv.gz")
        : undefined) ?? files.find((f) => f.path === mode + ".csv");
    return file ? [{ mode, file }] : [];
  });
  const [selected, setSelected] = useState("");
  const current = modes.find((m) => m.mode === selected) ?? modes[0];
  const { data, isLoading } = useQuery({
    queryKey: ["profile-curve", current?.file.url],
    enabled: !!current,
    queryFn: ({ signal }) => loadCurves(current.file, signal),
    retry: false,
    staleTime: Infinity,
  });
  if (!current) return null;
  const picker = modes.length > 1 && (
    <div className="pc-modes">
      {modes.map(({ mode }) => (
        <button
          type="button"
          key={mode}
          aria-pressed={mode === current.mode}
          onClick={() => setSelected(mode)}
        >
          {mode === "color_temp" ? "White" : mode === "hs" ? "Color" : colorModeLabel(mode)}
        </button>
      ))}
    </div>
  );
  if (!data?.length)
    return (
      <>
        {picker}
        <p role="status">
          {isLoading ? "Loading measurements…" : "Interactive measurements unavailable."}
        </p>
      </>
    );
  return (
    <PowerChart key={current.file.url} curves={data}>
      {picker}
    </PowerChart>
  );
};
