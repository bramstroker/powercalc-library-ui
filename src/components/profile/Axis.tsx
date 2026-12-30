export const Axis = ({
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
        {Number(value.toFixed(1))}
        {unit}
      </output>
      <input
        aria-label={name}
        type="range"
        min={0}
        max={values.length - 1}
        value={index}
        aria-valuetext={Number(value.toFixed(1)) + unit}
        onChange={(e) => change(values[e.target.valueAsNumber])}
      />
    </label>
  );
};
