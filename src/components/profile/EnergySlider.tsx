export const EnergySlider = ({
  label,
  min = 0,
  max,
  step = 1,
  value,
  display,
  change,
  tone,
}: {
  label: string;
  min?: number;
  max: number;
  step?: number;
  value: number;
  display: string;
  change: (next: number) => void;
  tone?: string;
}) => (
  <label className="pc-slider">
    {label}
    <b>{display}</b>
    <input
      type="range"
      aria-label={label}
      aria-valuetext={display}
      min={min}
      max={max}
      step={step}
      value={value}
      className={tone}
      style={{
        backgroundSize:
          tone === "kelvin" ? "100% 5px" : ((value - min) / (max - min)) * 100 + "% 5px, 100% 5px",
      }}
      onChange={(e) => change(e.target.valueAsNumber)}
    />
  </label>
);
