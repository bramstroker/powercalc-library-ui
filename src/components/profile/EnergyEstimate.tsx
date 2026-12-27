import { Box, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { comparisons } from "../../config/comparisons.mjs";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import type { PowerProfile } from "../../types/PowerProfile";
import { annualKwh, comparisonGroup, hasSwitchStates, isPlug } from "../../utils/energy";
import { PriceField } from "../shared/PriceField";

export const EnergyEstimate = ({ profile }: { profile: PowerProfile }) => {
  const { price, annualCost, updatePrice } = useElectricityPrice();
  const group = comparisonGroup(profile);
  const docked = group === "robot-vacuums" ? profile.dockedIdlePower : undefined;
  const standby = docked ?? profile.standbyPower;
  const on = hasSwitchStates(profile) ? profile.standbyPowerOn : undefined;
  const plug = isPlug(profile);
  const self = plug || profile.onlySelfUsage || on != null;
  if (standby == null && on == null && !plug) return null;

  const states = [];
  if (standby != null)
    states.push({
      label: docked != null ? "Docked idle" : on != null || plug ? "Switched off" : "Standby",
      watts: standby,
      estimated: docked == null && profile.standbyPowerEstimated,
    });
  if (on != null) states.push({ label: "Switched on", watts: on, estimated: false });

  return (
    <Box
      component="section"
      aria-labelledby="annual-energy"
      sx={{
        my: 2.5,
        px: 2,
        py: 1.75,
        border: 1,
        borderColor: "divider",
        borderRadius: 2,
        backgroundColor: "action.hover",
      }}
    >
      <Typography variant="subtitle1" component="h2" id="annual-energy" sx={{ fontWeight: 700 }}>
        {self ? "Annual energy use of the device itself" : "Annual standby consumption"}
      </Typography>
      {states.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary">
            {docked != null &&
              "This includes the fully charged robot and station. The profile’s standby field can refer to the empty dock. "}
            {states.length > 1
              ? "Compare a full year switched off with a full year switched on."
              : "This estimate assumes 24 hours a day in this state for 365 days."}
            {self ? " Connected appliances are excluded." : " Active use is excluded."}
          </Typography>
          <Stack
            direction="row"
            sx={{
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 4,
              rowGap: 1.5,
              justifyContent: "space-between",
              my: 1.5,
            }}
          >
            {states.map(({ label, watts, estimated }) => {
              const energy = annualKwh(watts);
              return (
                <Box key={label}>
                  <Typography variant="body2" color="text.secondary">
                    {label} · {watts} W{estimated && " (estimated)"}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: "1.15rem",
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {energy.toFixed(2)} kWh{" "}
                    <Box component="span" sx={{ color: "primary.main", ml: 0.75 }}>
                      {annualCost(energy)}
                    </Box>
                  </Typography>
                </Box>
              );
            })}
            <PriceField value={price} onChange={updatePrice} />
          </Stack>
        </>
      )}
      {plug && (
        <Typography variant="body2">
          {profile.deviceSpecs?.maxLoadWatts != null
            ? `Maximum connected load · ${profile.deviceSpecs.maxLoadWatts} W`
            : "This profile has no load rating."}{" "}
          {profile.productUrl && (
            <Link href={profile.productUrl} target="_blank" rel="noopener noreferrer">
              Check manufacturer specifications
            </Link>
          )}
        </Typography>
      )}
      {group && (
        <Link
          component={RouterLink}
          to={`/compare/${group}`}
          sx={{ display: "inline-block", mt: 1, fontWeight: 600, fontSize: "0.875rem" }}
        >
          {plug
            ? "Compare smart plugs"
            : group === "echo-vs-nest"
              ? "Compare Amazon Echo and Google Nest"
              : "Compare " + comparisons[group].label}{" "}
          →
        </Link>
      )}
    </Box>
  );
};
