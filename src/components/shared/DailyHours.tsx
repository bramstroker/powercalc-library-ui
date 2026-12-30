import { Box } from "@mui/material";

export const DailyHours = ({
  hours,
  change,
  label = "Switched on",
  presets = false,
}: {
  hours: number;
  change: (hours: number) => void;
  label?: string;
  presets?: boolean;
}) => (
  <Box
    sx={{ flex: "1 1 200px", minWidth: 0, fontSize: "0.85rem", fontVariantNumeric: "tabular-nums" }}
  >
    <label>
      {label} per day <b style={{ float: "right" }}>{hours} h</b>
      <Box
        component="input"
        type="range"
        min={0}
        max={24}
        step={0.5}
        value={hours}
        onChange={(event) => change(event.target.valueAsNumber)}
        aria-valuetext={hours + " hours per day"}
        sx={{
          display: "block",
          width: "100%",
          m: 0,
          height: 24,
          accentColor: "var(--mui-palette-primary-main)",
        }}
      />
    </label>
    {presets && (
      <Box sx={{ display: "flex", gap: 0.75, mt: 0.5 }}>
        {[0, 8, 24].map((h) => (
          <Box
            component="button"
            key={h}
            type="button"
            aria-pressed={hours === h}
            onClick={() => change(h)}
            sx={{
              flex: 1,
              px: 0.25,
              whiteSpace: "nowrap",
              borderRadius: 1,
              border: 1,
              borderColor: hours === h ? "primary.main" : "divider",
              cursor: "pointer",
              color: hours === h ? "primary.main" : "text.primary",
              bgcolor: "background.paper",
              font: "inherit",
              minHeight: 28,
            }}
          >
            {h} h
          </Box>
        ))}
      </Box>
    )}
  </Box>
);
