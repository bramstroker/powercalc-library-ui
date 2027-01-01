import { Box, Button, Chip, Typography } from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router";

import type { PowerProfile } from "../../types/PowerProfile";
import { comparisonKey, comparisonUrl, MAX_DEVICES } from "../../utils/comparisonSelection";

export type Selection = {
  profiles: PowerProfile[];
  toggle: (profile: PowerProfile) => void;
};

export const CompareCheckbox = ({
  profile,
  selection,
  tabIndex,
}: {
  profile: PowerProfile;
  selection: Selection;
  tabIndex?: number;
}) => {
  const checked = selection.profiles.some((item) => comparisonKey(item) === comparisonKey(profile));
  return (
    <Box
      component="label"
      sx={{ display: "grid", placeItems: "center", width: 40, minHeight: 36, cursor: "pointer" }}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key === " ") event.stopPropagation();
      }}
    >
      <input
        type="checkbox"
        aria-label={"Compare " + profile.manufacturer.fullName + " " + profile.modelId}
        tabIndex={tabIndex}
        checked={checked}
        disabled={!checked && selection.profiles.length >= MAX_DEVICES}
        onChange={() => selection.toggle(profile)}
        style={{
          width: 18,
          height: 18,
          margin: 0,
          accentColor: "var(--mui-palette-primary-main)",
          cursor: "inherit",
        }}
      />
    </Box>
  );
};

export const CompareSelection = ({ profiles, toggle }: Selection) => {
  const { search, state } = useLocation();
  const count = profiles.length;
  const href = comparisonUrl(profiles, state?.compareHours ?? 4, state?.differences ?? false);
  return (
    <Box
      role="region"
      aria-label="Comparison selection"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        flexWrap: "wrap",
        px: 2,
        py: 1,
        bgcolor: "background.paper",
        borderBottom: 1,
        borderColor: "divider",
        position: { xs: "sticky", md: "static" },
        top: 0,
        zIndex: 2,
      }}
    >
      <Typography variant="body2" role="status" sx={{ fontWeight: 600 }}>
        {count === 0
          ? "Select 2–4 devices"
          : count === 1
            ? "Select one more"
            : count + " of " + MAX_DEVICES + " selected"}
      </Typography>
      {count > 0 && (
        <Box
          sx={{
            display: "flex",
            gap: 0.75,
            flexWrap: "wrap",
            minWidth: 0,
            flex: { xs: "1 0 100%", sm: "1 1 0" },
            order: { xs: 1, sm: 0 },
          }}
        >
          {profiles.map((profile) => (
            <Chip
              key={comparisonKey(profile)}
              size="small"
              label={
                profiles.some((other) => other !== profile && other.modelId === profile.modelId)
                  ? profile.manufacturer.fullName + " " + profile.modelId
                  : profile.modelId
              }
              aria-label={"Remove " + profile.manufacturer.fullName + " " + profile.modelId}
              title={profile.manufacturer.fullName + " " + profile.modelId}
              onDelete={() => toggle(profile)}
              sx={{ maxWidth: { xs: "48%", sm: "100%" } }}
            />
          ))}
        </Box>
      )}
      <Button
        size="small"
        variant="contained"
        component={RouterLink}
        to={href}
        state={{ libraryQuery: search }}
        disabled={count < 2}
        sx={{ ml: "auto", textTransform: "none" }}
      >
        Compare{count > 1 ? " (" + count + ")" : ""}
      </Button>
    </Box>
  );
};
