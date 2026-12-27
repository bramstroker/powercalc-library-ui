import { Box, Link, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink } from "react-router";

import { STUDY_PATH } from "../../config/comparisons.mjs";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import type { ComparisonData } from "../../route-modules/comparison";
import { annualKwh, median } from "../../utils/energy";
import { connectivityLabel, humanizeIdentifier } from "../../utils/profilePresentation";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { PriceField } from "../shared/PriceField";

import styles from "./DeviceComparison.css?inline";

export const DeviceComparison = ({
  devices,
  group,
  label,
  title,
  description,
  note,
}: ComparisonData) => {
  const plugs = group === "smart-plugs" || group === "zigbee-vs-wifi";
  const vacuums = group === "robot-vacuums";
  const powerLabel = plugs ? "Off" : vacuums ? "Docked idle" : "Standby";
  const hue = group === "philips-hue";
  const lights = hue || group === "ikea-vs-hue" || group === "smart-bulbs";
  const [socket, setSocket] = useState("");
  const [form, setForm] = useState("");
  const sockets = [...new Set(devices.flatMap((d) => d.sockets ?? []))].sort();
  const forms = [...new Set(devices.map((d) => d.form).filter((f) => f != null))].sort();
  const [query, setQuery] = useState("");
  const [connectivity, setConnectivity] = useState("");
  const [voltage, setVoltage] = useState("");
  const { price, annualCost, updatePrice } = useElectricityPrice();
  const [hours, setHours] = useState(24);
  const [order, setOrder] = useState("energy");
  const voltages = [
    ...new Set(devices.map((device) => device.voltage).filter((v) => v != null)),
  ].sort((a, b) => a - b);
  const connections = [...new Set(devices.flatMap((device) => device.connectivity))].sort();
  const search = query.trim().toLowerCase();
  const rows = devices
    .filter((device) => {
      const name = `${device.brand} ${device.name} ${device.model}`.toLowerCase();
      return (
        (!socket || device.sockets?.includes(socket)) &&
        (!form || device.form === form) &&
        (!voltage || String(device.voltage) === voltage) &&
        (!connectivity || device.connectivity.some((type) => type === connectivity)) &&
        search.split(/\s+/).every((word) => name.includes(word))
      );
    })
    .map((device) => ({
      ...device,
      energy:
        plugs && device.on != null
          ? annualKwh(device.on, hours) + annualKwh(device.standby, 24 - hours)
          : annualKwh(device.standby),
    }));
  rows.sort((a, b) => {
    if (order === "device")
      return `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`, "en");
    if (order === "off") return a.standby - b.standby;
    return order === "descending" ? b.energy - a.energy : a.energy - b.energy;
  });
  const cohorts =
    group === "zigbee-vs-wifi"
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
      <Stack direction="row" sx={{ mt: 1, gap: 2, flexWrap: "wrap" }}>
        {plugs && (
          <Link component={RouterLink} to={STUDY_PATH}>
            Read the smart plug study →
          </Link>
        )}
        {group === "smart-plugs" && (
          <Link component={RouterLink} to="/compare/zigbee-vs-wifi">
            Zigbee vs Wi-Fi →
          </Link>
        )}
        {group === "zigbee-vs-wifi" && (
          <Link component={RouterLink} to="/compare/smart-plugs">
            All smart plugs →
          </Link>
        )}
        {lights && group !== "ikea-vs-hue" && (
          <Link component={RouterLink} to="/compare/ikea-vs-hue">
            IKEA vs Philips Hue →
          </Link>
        )}
        {lights && group !== "smart-bulbs" && (
          <Link component={RouterLink} to="/compare/smart-bulbs">
            All smart bulbs →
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
        <Stack direction="row" sx={{ gap: 2, alignItems: "end", flexWrap: "wrap" }}>
          <TextField
            type="search"
            label="Find a model or brand"
            size="small"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            sx={{ flex: "1 1 200px", minWidth: 0 }}
          />
          {group !== "zigbee-vs-wifi" && voltages.length > 0 && (
            <label className="comparison-control">
              Mains voltage
              <select value={voltage} onChange={(e) => setVoltage(e.target.value)}>
                <option value="">All voltages</option>
                {voltages.map((v) => (
                  <option key={v} value={v}>
                    {v} V
                  </option>
                ))}
              </select>
            </label>
          )}
          {sockets.length > 0 && (
            <label className="comparison-control">
              Socket
              <select value={socket} onChange={(e) => setSocket(e.target.value)}>
                <option value="">All sockets</option>
                {sockets.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
          {forms.length > 0 && (
            <label className="comparison-control">
              Light type
              <select value={form} onChange={(e) => setForm(e.target.value)}>
                <option value="">All lights</option>
                {forms.map((f) => (
                  <option key={f} value={f}>
                    {humanizeIdentifier(f)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(plugs || lights) && connections.length > 1 && (
            <label className="comparison-control">
              Connectivity
              <select value={connectivity} onChange={(e) => setConnectivity(e.target.value)}>
                <option value="">All types</option>
                {connections.map((type) => (
                  <option key={type} value={type}>
                    {connectivityLabel(type)}
                  </option>
                ))}
              </select>
            </label>
          )}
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
                onChange={(event) => setHours(Number(event.target.value))}
              />
            </label>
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
                      {kwh.toFixed(2)} kWh{" "}
                      <Typography component="span" color="text.secondary">
                        / year
                      </Typography>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Median for this selection · {annualCost(kwh)} per year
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
          <select value={order} onChange={(e) => setOrder(e.target.value)}>
            <option value="energy">Lowest annual use</option>
            <option value="descending">Highest annual use</option>
            {plugs && <option value="off">Lowest off power</option>}
            <option value="device">Brand and model</option>
          </select>
        </label>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {plugs
          ? "Annual use includes both switch states."
          : vacuums
            ? "Annual use assumes the robot is always docked and idle."
            : "Annual use assumes continuous standby."}{" "}
        {note}
      </Typography>
      <table className="comparison-table" aria-label={title}>
        <thead>
          <tr>
            <th scope="col">Device</th>
            <th scope="col">{powerLabel}</th>
            {plugs && <th scope="col">On</th>}
            {hue && <th scope="col">Max power</th>}
            <th scope="col">Energy / year</th>
            <th scope="col">Cost / year</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.path}>
              <th scope="row">
                <Link component={RouterLink} to={row.path} underline="hover">
                  {row.name.startsWith("Philips Hue") ? row.name : row.brand + " " + row.name}
                </Link>
                <span>
                  {row.model} · {row.voltage ? `${row.voltage} V` : "Voltage unknown"}
                  {row.sockets?.length ? " · " + row.sockets.join("/") : ""}
                  {row.form && " · " + humanizeIdentifier(row.form)}
                  {(lights || plugs) && row.connectivity.length > 0 && (
                    <> · {row.connectivity.map(connectivityLabel).join(", ")}</>
                  )}
                  {row.estimated && " · Estimated standby"}
                </span>
              </th>
              <td data-label={powerLabel}>{row.standby} W</td>
              {plugs && <td data-label="On">{row.on} W</td>}
              {hue && <td data-label="Max power">{row.peak != null ? row.peak + " W" : "—"}</td>}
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
          : vacuums
            ? "Annual energy assumes 24 hours a day at full charge on the dock."
            : "Annual energy assumes 24 hours a day in standby."}{" "}
        {lights
          ? "We exclude estimated standby values and profiles linked to other models. "
          : vacuums
            ? "We include only profiles with a measured docked idle value and exclude linked profiles. "
            : ""}
        We multiply watts by hours per day and 365 days, then divide by 1,000 to get kWh. Costs use
        your price per kWh. Contributors use different meters and test conditions. Open a device to
        check its measurement details.
      </Typography>
    </>
  );
};
