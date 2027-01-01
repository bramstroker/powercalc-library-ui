import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { Alert, Box, Button, Checkbox, FormControlLabel, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { useLibrary } from "../../context/LibraryContext";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { useScenarioParams } from "../../hooks/useScenarioParams";
import {
  comparisonKey,
  comparisonUrl,
  resolveSelection,
  selectionValue,
} from "../../utils/comparisonSelection";
import { dailyHours } from "../../utils/energyScenario";
import { profileProductName } from "../../utils/profilePresentation";
import { profilePath } from "../../utils/urlSlugs.mjs";
import { DeviceTypeIcon } from "../profile/DeviceTypeIcon";
import { DailyHours } from "../shared/DailyHours";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { PriceField } from "../shared/PriceField";

import { comparisonRows } from "./comparisonRows";
import styles from "./CustomComparison.css?inline";

const ShareButton = ({ path }: { path: string }) => {
  const [feedback, setFeedback] = useState<"copied" | "manual">();
  const url = new URL(path, window.location.origin).href;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback("copied");
    } catch {
      setFeedback("manual");
    }
  };
  return (
    <>
      <Button
        variant="outlined"
        startIcon={<ContentCopyIcon />}
        onClick={() => void copy()}
        sx={{ textTransform: "none" }}
      >
        {feedback === "copied" ? "Link copied" : "Copy link"}
      </Button>
      {feedback === "manual" && (
        <input
          aria-label="Comparison link"
          value={url}
          readOnly
          onFocus={(event) => event.target.select()}
          style={{ maxWidth: "100%" }}
        />
      )}
    </>
  );
};

export const CustomComparison = () => {
  const { powerProfilesBySlugKey } = useLibrary();
  const { state } = useLocation();
  const { searchParams, change } = useScenarioParams();
  const { profiles, skipped } = resolveSelection(
    searchParams.get("compare"),
    powerProfilesBySlugKey,
  );
  const hours = dailyHours(searchParams, 4);
  const differences = searchParams.get("differences") === "1";
  const tariff = useElectricityPrice();
  const { sections, scheduled, standbyOnly } = comparisonRows(profiles, hours, tariff.cost);
  const path = comparisonUrl(profiles, hours, differences);
  const query = new URLSearchParams(state?.libraryQuery);
  query.set("compare", selectionValue(profiles));
  const editLink = (
    <Button
      component={RouterLink}
      to={"/?" + query}
      state={{ compareHours: hours, differences }}
      startIcon={<EditOutlinedIcon />}
      variant={profiles.length < 2 ? "contained" : "outlined"}
      sx={{ textTransform: "none" }}
    >
      {profiles.length < 2 ? "Select devices" : "Edit selection"}
    </Button>
  );
  const visible = sections
    .map((section) => ({
      ...section,
      rows: section.rows.filter((row) => !differences || row.different),
    }))
    .filter((section) => section.rows.length > 0);
  return (
    <>
      <style>{styles}</style>
      <DirectoryHeader
        title="Compare devices"
        summary={
          profiles.length < 2
            ? "Choose two to four devices in the library. You can change searches and filters between selections."
            : "Share your selection and schedule by link. Your electricity price stays in this browser."
        }
        actions={
          <>
            {editLink}
            {profiles.length >= 2 && <ShareButton key={path} path={path} />}
          </>
        }
      />
      {skipped > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Some devices were unavailable, repeated or beyond the four-device limit. Check your
          selection.
        </Alert>
      )}
      {profiles.length === 1 && (
        <Typography>
          {profiles[0].manufacturer.fullName} {profiles[0].modelId} selected. Add at least one more
          device.
        </Typography>
      )}
      {profiles.length >= 2 && (
        <>
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              flexWrap: "wrap",
              gap: { xs: 1.5, md: 4 },
              border: 1,
              borderColor: "divider",
              borderRadius: 2,
              px: 2,
              py: 1.5,
              mb: 2,
            }}
          >
            {scheduled && (
              <Box sx={{ flex: "1 1 270px", maxWidth: 420 }}>
                <DailyHours
                  hours={hours}
                  label="Active hours"
                  change={(value) => change("hours", String(value), "4")}
                />
              </Box>
            )}
            <PriceField tariff={tariff} />
            <FormControlLabel
              sx={{ ml: { md: "auto" }, mr: 0 }}
              control={
                <Checkbox
                  checked={differences}
                  onChange={(event) => change("differences", event.target.checked ? "1" : "")}
                />
              }
              label={<Typography variant="body2">Differences only</Typography>}
            />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {scheduled && "Active hours use peak or switch-on power. Other hours use standby. "}
            {standbyOnly && hours > 0 && "Set hours to 0 for devices with only standby data. "}
            {profiles.some((p) => p.typicalPower != null) &&
              "24 h averages already include idle time. "}
            Dashes indicate missing data. Highlighted rows differ.
            {profiles.length > 2 && (
              <Box component="span" sx={{ display: { xs: "block", sm: "none" }, fontWeight: 600 }}>
                Scroll sideways to see all {profiles.length} devices.
              </Box>
            )}
          </Typography>
          {!visible.length && (
            <Alert severity="info" sx={{ mb: 2 }}>
              All available values match. Turn off Differences only to see them.
            </Alert>
          )}
          <div className="pc-custom" role="region" aria-label="Device comparison" tabIndex={0}>
            <table
              style={
                {
                  minWidth:
                    "calc(var(--label-width) + " + profiles.length + " * var(--device-width))",
                  "--devices": profiles.length,
                } as React.CSSProperties
              }
            >
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  {profiles.map((profile) => (
                    <th key={comparisonKey(profile)} scope="col">
                      <div className="pc-custom-brand">
                        <DeviceTypeIcon deviceType={profile.deviceType} />
                        {profile.manufacturer.fullName}
                      </div>
                      <RouterLink
                        to={profilePath(profile.manufacturer.dirName, profile.modelId)}
                        state={{ libraryPath: path, libraryQuery: state?.libraryQuery }}
                      >
                        {profile.modelId}
                      </RouterLink>
                      <div className="pc-custom-name">{profileProductName(profile)}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              {visible.map(({ label, rows }) => (
                <tbody key={label}>
                  <tr>
                    <th scope="rowgroup" colSpan={profiles.length + 1}>
                      <span>{label}</span>
                    </th>
                  </tr>
                  {rows.map((row) => (
                    <tr
                      key={row.label}
                      data-annual={row.annual || undefined}
                      className={row.different ? "is-different" : undefined}
                    >
                      <th scope="row">{row.label}</th>
                      {row.values.map((value, i) => (
                        <td key={comparisonKey(profiles[i])}>{value}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
            Annual estimates use 365 days. Standby per year assumes 24 hours in standby. Rated
            efficiency uses the manufacturer’s lumens and rated watts. Open a model for
            variant-specific data.
          </Typography>
        </>
      )}
    </>
  );
};
