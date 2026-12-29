import { useState } from "react";

type Props = {
  modes: Record<string, number[]>;
  note?: string;
};

export const SpotlightChart = ({ modes, note }: Props) => {
  const names = Object.keys(modes);
  const [selected, setSelected] = useState(names[0]);
  // Use one scale across modes so that switching modes preserves the visual comparison.
  const limit = Math.max(1, ...Object.values(modes).flat());
  if (!names.length) return null;
  return (
    <section className="pc-spotlight" aria-labelledby="spotlight-title">
      <h2 id="spotlight-title">Power by spotlight level</h2>
      <p>
        Each bar shows total camera power with the spotlight on. Use this value in place of the
        reading above.
      </p>
      {names.length > 1 && (
        <label className="pc-variant">
          Camera mode
          <select value={selected} onChange={(event) => setSelected(event.target.value)}>
            {names.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      )}
      <div aria-live="polite" aria-atomic="true">
        {modes[selected].map((watts, index) => (
          <div className="pc-bar" key={index}>
            <span>Level {index + 1}</span>
            <span aria-hidden="true">
              <span style={{ width: (100 * watts) / limit + "%" }} />
            </span>
            <b>{watts.toFixed(2)} W</b>
          </div>
        ))}
      </div>
      {note && <p>{note}</p>}
    </section>
  );
};
