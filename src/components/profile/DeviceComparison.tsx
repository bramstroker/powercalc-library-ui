import { Box, Link, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router";

import { comparisons } from "../../config/comparisons.mjs";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { useHydratedSearchParams } from "../../hooks/useHydratedSearchParams";
import type { ComparisonData } from "../../route-modules/comparison";
import { annualKwh, median, type ComparisonGroup } from "../../utils/energy";
import { createProfileMatcher } from "../../utils/libraryFiltering";
import { plural } from "../../utils/plural";
import { connectivityLabel, humanizeIdentifier } from "../../utils/profilePresentation";
import { deviceTypePath } from "../../utils/urlSlugs.mjs";
import { MobileDetails } from "../shared/MobileDetails";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { PriceField } from "../shared/PriceField";
import { ResponsiveFilters } from "../shared/ResponsiveFilters";

import styles from "./DeviceComparison.css?inline";

const relatedComparisons: Record<ComparisonGroup, ComparisonGroup[]> = {
  "smart-plugs": ["zigbee-vs-wifi", "shelly"],
  "zigbee-vs-wifi": ["smart-plugs"],
  "philips-hue": ["hue-gu10", "smart-led-strips", "ikea-vs-hue", "smart-bulbs"],
  "smart-bulbs": [
    "zigbee-bulbs",
    "wifi-vs-zigbee-bulbs",
    "ikea-vs-hue",
    "e27-filament-bulbs",
    "e14-candle-bulbs",
  ],
  "ikea-vs-hue": ["ikea-tradfri", "philips-hue", "smart-bulbs"],
  "zigbee-bulbs": ["wifi-vs-zigbee-bulbs", "ikea-tradfri", "smart-bulbs"],
  "wifi-vs-zigbee-bulbs": ["zigbee-bulbs", "smart-bulbs"],
  "hue-gu10": ["philips-hue", "ikea-vs-hue"],
  "ikea-tradfri": ["ikea-vs-hue", "zigbee-bulbs"],
  "smart-led-strips": ["philips-hue", "smart-bulbs"],
  "e27-filament-bulbs": ["smart-bulbs", "e14-candle-bulbs"],
  "e14-candle-bulbs": ["smart-bulbs", "ikea-tradfri", "e27-filament-bulbs"],
  soundbars: ["sonos-speakers", "echo-vs-nest"],
  "sonos-speakers": ["soundbars", "echo-vs-nest"],
  "echo-vs-nest": ["sonos-speakers"],
  shelly: ["smart-plugs"],
  "network-devices": [],
  "robot-vacuums": [],
};

// A router navigation can commit after the next keystroke or slider event. Keep the
// controls on the latest selection until the URL catches up, then follow it again.
const useComparisonParams = () => {
  const [urlParams, setUrlParams] = useHydratedSearchParams();
  const [pending, setPending] = useState<URLSearchParams>();
  if (pending && pending.toString() === urlParams.toString()) setPending(undefined);
  const searchParams = pending ?? urlParams;

  const change = (key: string, value: string, defaultValue = "") => {
    const next = new URLSearchParams(searchParams);
    if (value === defaultValue) next.delete(key);
    else next.set(key, value);
    apply(next);
  };

  const apply = (next: URLSearchParams) => {
    setPending(next);
    setUrlParams(next, { replace: true, preventScrollReset: true });
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    for (const key of ["mainsVoltage", "socket", "formFactor", "connectivity"]) next.delete(key);
    apply(next);
  };

  return { searchParams, change, clearFilters };
};

export const DeviceComparison = ({
  devices,
  group,
  label,
  title,
  description,
  note,
  summary,
  showPeak,
}: ComparisonData) => {
  const plugs = group === "smart-plugs" || group === "zigbee-vs-wifi";
  const vacuums = group === "robot-vacuums";
  const network = group === "network-devices";
  const switches = group === "shelly";
  const powerLabel = network ? "Fixed power" : plugs || switches ? "Off" : "Standby";
  const deviceType = devices[0]?.deviceType;
  const singleType = deviceType && devices.every((device) => device.deviceType === deviceType);
  const lights = devices.some((device) => device.deviceType === "light");
  const showForm = group === "philips-hue" || network;
  const radioComparison = group === "zigbee-vs-wifi" || group === "wifi-vs-zigbee-bulbs";
  const assumption = network
    ? "continuous operation at the listed power"
    : switches
      ? "the output stays off all day"
      : vacuums
        ? "the robot is always docked and idle"
        : "continuous standby";
  const { pathname } = useLocation();
  const { searchParams, change, clearFilters } = useComparisonParams();
  const libraryPath = searchParams.size ? pathname + "?" + searchParams : pathname;
  const { price, annualCost, updatePrice } = useElectricityPrice();
  const sockets = [...new Set(devices.flatMap((d) => d.deviceSpecs?.socket ?? []))].sort();
  const forms = [
    ...new Set(devices.map((d) => d.deviceSpecs?.formFactor).filter((f) => f != null)),
  ].sort();
  const voltages = [
    ...new Set(devices.map((device) => device.mainsVoltage).filter((v) => v != null)),
  ].sort((a, b) => a - b);
  const connections = [
    ...new Set(devices.flatMap((device) => device.deviceSpecs?.connectivity ?? [])),
  ].sort();
  const showVoltage = !radioComparison && voltages.length > 1;
  const showSocket = sockets.length > 1 && group !== "hue-gu10";
  const showFormFilter = showForm && forms.length > 1;
  const showConnectivity = (plugs || lights) && connections.length > 1;

  // Shared links can outlive a filter option or point to a different comparison.
  const selected = (key: string, options: readonly (string | number)[]) => {
    const value = searchParams.get(key) ?? "";
    return options.some((option) => String(option) === value) ? value : "";
  };
  const query = searchParams.get("q") ?? "";
  const voltage = showVoltage ? selected("mainsVoltage", voltages) : "";
  const socket = showSocket ? selected("socket", sockets) : "";
  const form = showFormFilter ? selected("formFactor", forms) : "";
  const connectivity = showConnectivity ? selected("connectivity", connections) : "";
  const activeFilters = [voltage, socket, form, connectivity].filter(Boolean).length;
  const order =
    selected("sort", plugs ? ["descending", "device", "off"] : ["descending", "device"]) ||
    "energy";
  const hoursParam = searchParams.get("hours") ?? "";
  const hours = plugs && /^(?:[0-9]|1[0-9]|2[0-4])$/.test(hoursParam) ? Number(hoursParam) : 24;
  const matches = createProfileMatcher(query);
  const rows = devices
    .filter((device) => {
      return (
        (!socket || device.deviceSpecs?.socket?.includes(socket)) &&
        (!form || device.deviceSpecs?.formFactor === form) &&
        (!voltage || String(device.mainsVoltage) === voltage) &&
        (!connectivity ||
          device.deviceSpecs?.connectivity?.some((type) => type === connectivity)) &&
        matches(device)
      );
    })
    .map((device) => ({
      ...device,
      energy:
        plugs && device.on != null
          ? annualKwh(device.on, hours) + annualKwh(device.watts, 24 - hours)
          : annualKwh(device.watts),
    }));
  rows.sort((a, b) => {
    if (order === "device")
      return `${a.manufacturer.fullName} ${a.name}`.localeCompare(
        `${b.manufacturer.fullName} ${b.name}`,
        "en",
      );
    if (order === "off") return a.watts - b.watts;
    return order === "descending" ? b.energy - a.energy : a.energy - b.energy;
  });
  const cohorts = radioComparison
    ? ["Zigbee", "Wi-Fi"]
    : group === "ikea-vs-hue"
      ? ["IKEA", "Philips Hue"]
      : [];
  const maxEnergy = Math.max(0, ...rows.map((row) => row.energy));

  return (
    <>
      <style>{styles}</style>
      <PageBreadcrumbs
        items={[{ label: "Home", to: "/" }, { label: "Compare", to: "/compare" }, { label }]}
      />
      <Typography
        component="h1"
        variant="h3"
        sx={{ fontWeight: 800, fontSize: { xs: "1.85rem", sm: "2.6rem" }, mb: 1 }}
      >
        {title}
      </Typography>
      <MobileDetails label="About this comparison">
        <Typography sx={{ maxWidth: "84ch" }} color="text.secondary">
          {description}
        </Typography>
        {summary && (
          <Typography sx={{ mt: 1, maxWidth: "84ch", fontWeight: 600 }}>{summary}</Typography>
        )}
        {(relatedComparisons[group].length > 0 || singleType) && (
          <Stack direction="row" sx={{ mt: 1, gap: 2, flexWrap: "wrap" }}>
            {relatedComparisons[group].map((related) => (
              <Link key={related} component={RouterLink} to={`/compare/${related}`}>
                {related === "smart-bulbs"
                  ? "All smart bulbs"
                  : related === "smart-plugs"
                    ? "All smart plugs"
                    : comparisons[related].label}{" "}
                →
              </Link>
            ))}
            {singleType && (
              <Link component={RouterLink} to={deviceTypePath(deviceType)}>
                All {vacuums ? "robot vacuum" : humanizeIdentifier(deviceType).toLowerCase()}{" "}
                profiles →
              </Link>
            )}
          </Stack>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, maxWidth: "90ch" }}>
          {note}
        </Typography>
      </MobileDetails>
      <Box
        sx={{
          mt: { xs: 0.5, md: 2 },
          mb: 1.5,
          p: { xs: 1.25, md: 2 },
          bgcolor: "action.hover",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
        }}
      >
        <Stack
          direction="row"
          sx={{ columnGap: { xs: 1, md: 1.5 }, rowGap: 1.5, alignItems: "start", flexWrap: "wrap" }}
        >
          <TextField
            type="search"
            label="Find a model or brand"
            slotProps={{ inputLabel: { shrink: true } }}
            size="small"
            value={query}
            onChange={(event) => change("q", event.target.value)}
            sx={{ flex: { xs: "1 1 0", md: "1 1 200px" }, minWidth: 0, mt: { xs: 0, md: 2.5 } }}
          />
          {(showVoltage || showSocket || showFormFilter || showConnectivity) && (
            <ResponsiveFilters
              activeCount={activeFilters}
              resultCount={rows.length}
              onClear={clearFilters}
            >
              {showVoltage && (
                <label className="comparison-control">
                  Mains voltage
                  <select value={voltage} onChange={(e) => change("mainsVoltage", e.target.value)}>
                    <option value="">All voltages</option>
                    {voltages.map((v) => (
                      <option key={v} value={v}>
                        {v} V
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {showSocket && (
                <label className="comparison-control">
                  Socket
                  <select value={socket} onChange={(e) => change("socket", e.target.value)}>
                    <option value="">All sockets</option>
                    {sockets.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}
              {showFormFilter && (
                <label className="comparison-control">
                  {network ? "Device type" : "Light type"}
                  <select value={form} onChange={(e) => change("formFactor", e.target.value)}>
                    <option value="">{network ? "All devices" : "All lights"}</option>
                    {forms.map((f) => (
                      <option key={f} value={f}>
                        {humanizeIdentifier(f)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {showConnectivity && (
                <label className="comparison-control">
                  Connectivity
                  <select
                    value={connectivity}
                    onChange={(e) => change("connectivity", e.target.value)}
                  >
                    <option value="">All types</option>
                    {connections.map((type) => (
                      <option key={type} value={type}>
                        {connectivityLabel(type)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </ResponsiveFilters>
          )}
          <Box
            sx={(theme) => ({
              display: { xs: "grid", md: "contents" },
              width: "100%",
              gridTemplateColumns: plugs ? "repeat(2, minmax(0, 1fr))" : "1fr",
              gap: 1.5,
              alignItems: "end",
              [theme.breakpoints.down("md")]: { "& input": { width: "100%", minWidth: 0 } },
              "& label": { minWidth: 0 },
            })}
          >
            <PriceField value={price} onChange={updatePrice} />
            {plugs && (
              <label className="comparison-control comparison-hours">
                Switch on · {hours} h/day
                <input
                  type="range"
                  min="0"
                  max="24"
                  step="1"
                  value={hours}
                  onChange={(event) => change("hours", event.target.value, "24")}
                />
              </label>
            )}
          </Box>
        </Stack>
      </Box>
      {cohorts.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2,minmax(0,1fr))",
            gap: { xs: 1, md: 1.5 },
            mb: 1.5,
          }}
        >
          {cohorts.map((name) => {
            const subset = rows.filter((row) => row.cohort === name);
            const kwh = median(subset.map((row) => row.energy));
            return (
              <Box
                key={name}
                sx={{
                  p: { xs: 1, md: 1.5 },
                  borderRadius: 2,
                  border: 1,
                  borderColor: "divider",
                  overflowWrap: "anywhere",
                }}
              >
                <Typography
                  variant="subtitle1"
                  component="h2"
                  sx={{
                    fontWeight: 700,
                    fontSize: { xs: "0.8125rem", md: "1rem" },
                    lineHeight: 1.4,
                  }}
                >
                  {name} · {subset.length} {subset.length === 1 ? "model" : "models"}
                </Typography>
                {kwh == null ? (
                  <Typography>No matching models</Typography>
                ) : (
                  <>
                    <Typography
                      variant="h5"
                      component="p"
                      sx={{ fontWeight: 700, fontSize: { xs: "1rem", md: "1.5rem" }, my: 0.5 }}
                    >
                      {kwh.toFixed(2)} kWh{" "}
                      <Typography component="span" variant="body2" color="text.secondary">
                        / year
                      </Typography>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Median · {annualCost(kwh)}/yr
                    </Typography>
                  </>
                )}
              </Box>
            );
          })}
        </Box>
      )}
      <Stack
        direction="row"
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          flexWrap: "wrap",
          mb: 1.5,
        }}
      >
        <Typography variant="subtitle2" role="status" sx={{ flexShrink: 0 }}>
          {rows.length === devices.length
            ? plural(rows.length, "device")
            : `${rows.length} of ${devices.length} devices`}
        </Typography>
        <label className="comparison-control comparison-sort">
          <Box component="span" sx={{ "@media (max-width: 359px)": { display: "none" } }}>
            Sort by
          </Box>
          <select
            aria-label="Sort by"
            value={order}
            onChange={(e) => change("sort", e.target.value, "energy")}
          >
            <option value="energy">Lowest annual use</option>
            <option value="descending">Highest annual use</option>
            {plugs && <option value="off">Lowest off power</option>}
            <option value="device">Brand and model</option>
          </select>
        </label>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {plugs ? "Annual use includes both switch states." : `Annual use assumes ${assumption}.`}
      </Typography>
      <table className="comparison-table" aria-label={title}>
        <thead>
          <tr>
            <th scope="col">Device</th>
            <th scope="col">{powerLabel}</th>
            {plugs && <th scope="col">On</th>}
            {showPeak && <th scope="col">Max power</th>}
            <th scope="col">Energy / year</th>
            <th scope="col">Cost / year</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.path}>
              <th scope="row">
                <Link
                  component={RouterLink}
                  to={row.path}
                  state={{ libraryPath }}
                  underline="hover"
                >
                  {row.name.startsWith("Philips Hue")
                    ? row.name
                    : row.manufacturer.fullName + " " + row.name}
                </Link>
                <span>
                  {row.modelId} · {row.mainsVoltage ? `${row.mainsVoltage} V` : "Voltage unknown"}
                  {row.deviceSpecs?.socket?.length ? " · " + row.deviceSpecs?.socket.join("/") : ""}
                  {showForm &&
                    row.deviceSpecs?.formFactor &&
                    " · " + humanizeIdentifier(row.deviceSpecs.formFactor)}
                  {(lights || plugs) && !!row.deviceSpecs?.connectivity?.length && (
                    <> · {row.deviceSpecs.connectivity.map(connectivityLabel).join(", ")}</>
                  )}
                  {row.estimated && " · Estimated standby"}
                </span>
              </th>
              <td data-label={powerLabel}>{row.watts} W</td>
              {plugs && <td data-label="On">{row.on} W</td>}
              {showPeak && (
                <td data-label="Max power">{row.peak != null ? row.peak + " W" : "—"}</td>
              )}
              <td data-label="Energy / year">
                <div className="comparison-energy">
                  <div className="comparison-track" aria-hidden="true">
                    <div style={{ width: `${maxEnergy ? (100 * row.energy) / maxEnergy : 0}%` }} />
                  </div>
                  {row.energy.toFixed(2)} kWh
                </div>
              </td>
              <td data-label="Cost / year">
                <strong>{annualCost(row.energy)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <Typography sx={{ py: 3 }}>
          {devices.length
            ? "No devices match these filters."
            : "No profiles with comparable values are available."}
        </Typography>
      )}
      <Typography component="h2" variant="h6" sx={{ mt: 3 }}>
        How the estimates work
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: "90ch" }}>
        {plugs
          ? `Each day includes ${hours} hours switched on and ${24 - hours} hours switched off.`
          : "These estimates cover 24 hours a day."}{" "}
        {lights || vacuums || switches || group === "sonos-speakers" || group === "soundbars"
          ? "We exclude estimated standby values and profiles linked to other models. "
          : ""}
        We multiply watts by hours per day and 365 days, then divide by 1,000 to get kWh. Costs use
        your price per kWh. Contributors use different meters and test conditions. Open a device to
        check its measurement details.
      </Typography>
    </>
  );
};
