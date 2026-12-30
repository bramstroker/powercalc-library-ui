import { Box, Link, Stack, TextField, Typography } from "@mui/material";
import { Link as RouterLink, useLocation } from "react-router";

import { comparisons } from "../../config/comparisons.mjs";
import { studies } from "../../config/research.mjs";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { useScenarioParams } from "../../hooks/useScenarioParams";
import type { ComparisonData } from "../../route-modules/comparison";
import { annualKwh, median, type ComparisonGroup } from "../../utils/energy";
import {
  dailyHours,
  dailySchedule,
  formatEnergy,
  hasPlugSchedule,
  withPlugHours,
} from "../../utils/energyScenario";
import { createProfileMatcher } from "../../utils/libraryFiltering";
import { connectivityLabel, humanizeIdentifier } from "../../utils/profilePresentation";
import { deviceTypePath } from "../../utils/urlSlugs.mjs";
import { DailyHours } from "../shared/DailyHours";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { PriceField } from "../shared/PriceField";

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
  const plugs = hasPlugSchedule(group);
  const vacuums = group === "robot-vacuums";
  const network = group === "network-devices";
  const switches = group === "shelly";
  const powerLabel = network ? "Fixed power" : plugs || switches ? "Off" : "Standby";
  const deviceType = devices[0]?.deviceType;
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
  const { searchParams, change } = useScenarioParams();
  const libraryPath = searchParams.size ? pathname + "?" + searchParams : pathname;
  const tariff = useElectricityPrice();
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
  const order =
    selected("sort", plugs ? ["descending", "device", "off"] : ["descending", "device"]) ||
    "energy";
  const hours = plugs ? dailyHours(searchParams) : 0;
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
    .flatMap((device) => {
      const energy = plugs
        ? dailySchedule(device.watts, device.on, hours)?.total
        : annualKwh(device.watts);
      return energy == null ? [] : [{ ...device, energy }];
    });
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
      <Typography sx={{ maxWidth: "84ch" }} color="text.secondary">
        {description}
      </Typography>
      {summary && (
        <Typography sx={{ mt: 1, maxWidth: "84ch", fontWeight: 600 }}>{summary}</Typography>
      )}
      <Stack direction="row" sx={{ mt: 1, gap: 2, flexWrap: "wrap" }}>
        {plugs && (
          <Link component={RouterLink} to={studies.plugs.path}>
            Read the smart plug study →
          </Link>
        )}
        {lights && (
          <Link component={RouterLink} to={studies.bulbs.path}>
            Read the smart bulb study →
          </Link>
        )}
        {group === "smart-bulbs" && (
          <Link component={RouterLink} to={studies.ratings.path}>
            Rated vs measured bulb power →
          </Link>
        )}
        {(group === "sonos-speakers" || group === "echo-vs-nest" || group === "soundbars") && (
          <Link component={RouterLink} to={studies.speakers.path}>
            Read the smart speaker study →
          </Link>
        )}
        {relatedComparisons[group].map((related) => (
          <Link
            key={related}
            component={RouterLink}
            to={
              plugs && hasPlugSchedule(related)
                ? withPlugHours("/compare/" + related, hours)
                : "/compare/" + related
            }
          >
            {related === "smart-bulbs"
              ? "All smart bulbs"
              : related === "smart-plugs"
                ? "All smart plugs"
                : comparisons[related].label}{" "}
            →
          </Link>
        ))}
        {deviceType && devices.every((device) => device.deviceType === deviceType) && (
          <Link component={RouterLink} to={deviceTypePath(deviceType)}>
            All {vacuums ? "robot vacuum" : humanizeIdentifier(deviceType).toLowerCase()} profiles →
          </Link>
        )}
      </Stack>
      <Box
        sx={{
          mt: 3,
          mb: 2,
          p: 2,
          bgcolor: "action.hover",
          border: 1,
          borderColor: "divider",
          borderRadius: 2,
        }}
      >
        <Stack direction="row" sx={{ gap: 2, alignItems: "start", flexWrap: "wrap" }}>
          <TextField
            type="search"
            label="Find a model or brand"
            size="small"
            value={query}
            onChange={(event) => change("q", event.target.value)}
            sx={{ flex: "1 1 200px", minWidth: 0, mt: { xs: 0, sm: 2.5 } }}
          />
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
              <select value={connectivity} onChange={(e) => change("connectivity", e.target.value)}>
                <option value="">All types</option>
                {connections.map((type) => (
                  <option key={type} value={type}>
                    {connectivityLabel(type)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <PriceField tariff={tariff} />
          {plugs && (
            <DailyHours presets hours={hours} change={(n) => change("hours", String(n), "24")} />
          )}
        </Stack>
      </Box>
      {cohorts.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 240px),1fr))",
            gap: 1.5,
            mb: 2,
          }}
        >
          {cohorts.map((name) => {
            const subset = rows.filter((row) => row.cohort === name);
            const kwh = median(subset.map((row) => row.energy));
            return (
              <Box key={name} sx={{ p: 2, borderRadius: 2, border: 1, borderColor: "divider" }}>
                <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
                  {name} · {subset.length} {subset.length === 1 ? "model" : "models"}
                </Typography>
                {kwh == null ? (
                  <Typography>No matching models</Typography>
                ) : (
                  <>
                    <Typography variant="h5" component="p" sx={{ fontWeight: 700 }}>
                      {formatEnergy(kwh)}{" "}
                      <Typography component="span" color="text.secondary">
                        / year
                      </Typography>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Median for this selection · {tariff.cost(kwh)} per year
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
        <Typography variant="subtitle2" role="status">
          {rows.length} of {devices.length} devices
        </Typography>
        <label className="comparison-control comparison-sort">
          Sort by
          <select value={order} onChange={(e) => change("sort", e.target.value, "energy")}>
            <option value="energy">Lowest annual use</option>
            <option value="descending">Highest annual use</option>
            {plugs && <option value="off">Lowest off power</option>}
            <option value="device">Brand and model</option>
          </select>
        </label>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {plugs
          ? `Daily schedule per plug · ${hours} h on · ${24 - hours} h off. Uses the base profile for models with variants.`
          : `Annual use assumes ${assumption}.`}{" "}
        {note}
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
                  to={
                    plugs || switches
                      ? withPlugHours(row.path + (row.hasVariants ? "?basis=catalogue" : ""), hours)
                      : network || vacuums
                        ? row.path
                        : row.path + "?hours=0"
                  }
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
                  {formatEnergy(row.energy)}
                </div>
              </td>
              <td data-label="Cost / year">
                <strong>{tariff.cost(row.energy)}</strong>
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
