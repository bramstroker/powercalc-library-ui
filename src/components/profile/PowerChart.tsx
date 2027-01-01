import { useMemo, useState } from "react";

import type { DownloadLink } from "../../api/profileDetails.api";
import { colorModeLabel } from "../../utils/profilePresentation";

import { Axis } from "./Axis";
import { curveAxes, envelope, nearest, type Curve } from "./curves";
import { lightModes, useCurves } from "./lightCurves";
import type { ChartControls } from "./profileScenario";

export const PowerChart = ({
  curves,
  axis = "Brightness",
  children,
  controls,
}: {
  controls?: ChartControls;
  curves: Curve[];
  axis?: string;
  children?: React.ReactNode;
}) => {
  const [localPosition, setLocalPosition] = useState(75);
  const [localTemperature, setTemperature] = useState(2700);
  const position = controls?.position ?? localPosition;
  const temperature = controls?.kelvin ?? localTemperature;
  const setPosition = controls?.setPosition ?? setLocalPosition;
  const [color, setColor] = useState(240);
  const [sat, setSat] = useState(100);
  const [effect, setEffect] = useState(0);
  const range = useMemo(() => envelope(curves), [curves]);
  const { temperatures, kelvin, hues, hue, saturations, saturation } = curveAxes(
    curves,
    temperature,
    controls?.hue ?? color,
    controls?.saturation ?? sat,
  );
  const effects = curves.length > 1 && kelvin == null && hue == null;
  const curve = effects
    ? curves[effect]
    : curves.find((c) => c.kelvin === kelvin && c.hue === hue && c.saturation === saturation);
  if (!curve || range.length < 2) return null;
  const samples = controls?.mode ? curve.samples.filter((p) => p.level > 0) : curve.samples;
  if (!samples.length) return null;
  const levels = samples.map((p) => p.level);
  const level = nearest(levels, position);
  const point = samples[levels.indexOf(level)];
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
      {!controls && (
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
      )}
      <div className="pc-readout" aria-live="polite">
        {controls && "Nearest measurement · "}
        <strong>{point.watts} W</strong> at {pct}
        {curves.length > 1 ? " · " + curve.name : ""}
        {controls && (
          <span className="pc-hint">Drag the marker to adjust {axis.toLowerCase()}.</span>
        )}
      </div>
    </section>
  );
};

export const LightChart = ({
  files,
  controls,
}: {
  files: DownloadLink[];
  controls?: ChartControls;
}) => {
  const modes = lightModes(files);
  const [selected, setSelected] = useState("");
  const current = modes.find((m) => m.mode === (selected || controls?.mode)) ?? modes[0];
  const { data, isLoading } = useCurves(current?.file);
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
    <PowerChart
      key={current.file.url}
      curves={data}
      controls={current.mode === controls?.mode ? controls : undefined}
    >
      {picker}
    </PowerChart>
  );
};
