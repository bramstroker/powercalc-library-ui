import { Box, Link, Stack, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink } from "react-router";

import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import type { ComparisonData } from "../../route-modules/comparison";
import { annualKwh } from "../../utils/energy";
import { connectivityLabel } from "../../utils/profilePresentation";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { PriceField } from "../shared/PriceField";

import styles from "./DeviceComparison.css?inline";

export const DeviceComparison = ({ devices, group, title, description }: ComparisonData) => {
  const plugs = group === "smart-plugs";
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
  const maxEnergy = Math.max(0, ...rows.map((row) => row.energy));

  return (
    <>
      <style>{styles}</style>
      <PageBreadcrumbs
        items={[{ label: "Home", to: "/" }, { label: plugs ? "Smart plugs" : "Echo vs Nest" }]}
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
          {plugs && (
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
      <table className="comparison-table" aria-label={title}>
        <thead>
          <tr>
            <th scope="col">Device</th>
            <th scope="col">{plugs ? "Off" : "Standby"}</th>
            {plugs && <th scope="col">On</th>}
            <th scope="col">Energy / year</th>
            <th scope="col">Cost / year</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.path}>
              <th scope="row">
                <Link component={RouterLink} to={row.path} underline="hover">
                  {row.brand} {row.name}
                </Link>
                <span>
                  {row.model} · {row.voltage ? `${row.voltage} V` : "Voltage unknown"}
                  {plugs && row.connectivity.length > 0 && (
                    <> · {row.connectivity.map(connectivityLabel).join(", ")}</>
                  )}
                  {row.estimated && " · Estimated standby"}
                </span>
              </th>
              <td data-label={plugs ? "Off" : "Standby"}>{row.standby} W</td>
              {plugs && <td data-label="On">{row.on} W</td>}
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
          ? `Each day includes ${hours} hours switched on and ${24 - hours} hours switched off. Only plug profiles with a known mains voltage and both power readings are included.`
          : "Each device spends 24 hours a day in standby. Display settings and connected accessories can affect standby use."}{" "}
        We multiply watts by hours per day and 365 days, then divide by 1,000 to get kWh. Costs use
        your price per kWh. Contributors use different meters and test conditions. Open a device to
        check its measurement details.
      </Typography>
    </>
  );
};
