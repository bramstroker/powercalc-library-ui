import { type CSSProperties, useState } from "react";

import type { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { annualKwh, hasSwitchStates, isPlug } from "../../utils/energy";
import { PriceField } from "../shared/PriceField";

import type { Reading, Sample } from "./powerStates";

type Tariff = ReturnType<typeof useElectricityPrice>;
const watts = (w: number) => w + " W";
const energyPerPeriod = (average: number) => [
  { label: "Per day", value: (average * 24).toFixed(2) + " Wh" },
  { label: "Per month", value: (annualKwh(average) / 12).toFixed(2) + " kWh" },
];

export const EnergyEstimate = ({
  profile,
  tariff,
  states,
  points,
}: {
  profile: PowerProfile;
  tariff: Tariff;
  states: Reading[];
  points: Sample[];
}) => {
  const { standbyPower: standby, deviceSpecs: specs, deviceType: type } = profile;
  const vacuum = type === DeviceType.VACUUM_ROBOT;
  const plug = hasSwitchStates(profile) || isPlug(profile);
  const facts: { label: string; value: string; note?: string }[] = [];
  const constant = states.length === 1 && states[0].label === "On" ? states[0].watts : undefined;
  const idle =
    type === DeviceType.PRINTER ? states.find((s) => s.label === "Idle")?.watts : undefined;
  const typical = profile.typicalPower;
  const baseline = typical ?? standby ?? constant ?? idle;
  if (typical != null)
    facts.push({ label: "Typical power", value: watts(typical) }, ...energyPerPeriod(typical));
  else if (standby != null)
    facts.push({
      label: vacuum ? "Docked standby" : plug ? "Switch off" : "Standby",
      value: watts(standby),
      note: profile.standbyPowerEstimated ? "estimated, not measured" : undefined,
    });
  else if (constant != null) facts.push({ label: "Average power", value: watts(constant) });
  else if (idle != null) facts.push({ label: "Idle", value: watts(idle) });
  if (hasSwitchStates(profile))
    facts.push({ label: "Switch on", value: watts(profile.standbyPowerOn!) });
  const away = states.find((row) => row.label === "Robot away");
  if (away) facts.push({ label: "Empty dock", value: watts(away.watts) });
  const peak = points.length ? Math.max(...points.map((p) => p.watts)) : profile.maxPower;
  if (peak != null && !plug && peak !== baseline && (!vacuum || points.length))
    facts.push({ label: vacuum ? "Charging peak" : "Max power", value: watts(peak) });
  if (specs?.lumens) facts.push({ label: "Light output", value: specs.lumens + " lm" });
  else if (specs?.maxLoadWatts != null)
    facts.push({ label: "Maximum load", value: watts(specs.maxLoadWatts) });
  else if (plug && specs?.powerMonitoring != null)
    facts.push({ label: "Power monitoring", value: specs.powerMonitoring ? "Yes" : "No" });
  else if (states.length > 1 && !plug)
    facts.push({ label: "States", value: String(states.length) });
  else if (constant != null) facts.push(...energyPerPeriod(constant));
  else if (points.length > 1)
    facts.push({ label: "Measured settings", value: String(points.length) });
  else if (profile.subProfileCount)
    facts.push({ label: "Subprofiles", value: String(profile.subProfileCount) });
  if (!facts.length && !states.length) return null;
  const annual = baseline != null ? annualKwh(baseline) : null;
  const visible = facts.slice(0, 3);
  const hasTariff = annual != null || states.length > 0;
  // The parser can paint the readings before it reaches the tariff field.
  const layout = {
    "--pc-fact-columns": [
      ...visible.map(() => "minmax(0, 1fr)"),
      annual != null && "minmax(0, 1.4fr)",
      hasTariff && "calc(10rem + 2 * clamp(12px, 1.8vw, 26px))",
    ]
      .filter(Boolean)
      .join(" "),
    "--pc-fact-row": hasTariff ? "minmax(4rem, auto)" : undefined,
  } as CSSProperties;
  return (
    <section className="pc-facts" aria-label="Energy use" aria-busy={!tariff.ready} style={layout}>
      {visible.map(({ label, value, note }) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
          {note && <small>{note}</small>}
        </div>
      ))}
      {annual != null && (
        <div className="pc-year">
          <small>
            {typical != null
              ? "Typical annual use"
              : plug
                ? "Year switched off"
                : standby == null
                  ? "Year at this draw"
                  : vacuum
                    ? "Year on idle dock"
                    : "Year in standby"}
          </small>
          <strong>
            {annual.toFixed(2)} kWh <span>{tariff.annualCost(annual)}</span>
          </strong>
        </div>
      )}
      {hasTariff && <PriceField value={tariff.price} onChange={tariff.updatePrice} />}
      {typical != null && (
        <p className="pc-assumption">
          <b>Estimated 24-hour average.</b> {profile.typicalPowerDescription}
        </p>
      )}
    </section>
  );
};

export const OperatingCosts = ({
  profile,
  states,
  tariff,
}: {
  profile: PowerProfile;
  states: Reading[];
  tariff: Tariff;
}) => {
  const [hours, setHours] = useState(8);
  const plug = hasSwitchStates(profile) || isPlug(profile);
  const vacuum = profile.deviceType === DeviceType.VACUUM_ROBOT;
  const constant = states.length === 1 && states[0].label === "On";
  const yearly =
    plug ||
    profile.deviceType === DeviceType.SET_TOP_BOX ||
    profile.deviceType === DeviceType.PRINTER;
  const daily = !yearly && !constant;

  const rows = constant
    ? [
        { label: "Day", hours: 24 },
        { label: "Month", hours: 730 },
        { label: "Year", hours: 8760 },
      ].map((r) => ({ ...r, watts: states[0].watts }))
    : states.map((r) => ({ ...r, hours: yearly ? 8760 : 24 }));
  const schedule =
    yearly && states.length === 2 && states[1].label === "On"
      ? annualKwh(states[1].watts, hours) + annualKwh(states[0].watts, 24 - hours)
      : null;
  return (
    <section className="pc-costs">
      <h2>
        {plug
          ? "Device consumption"
          : vacuum
            ? "Power at the dock"
            : constant
              ? "Continuous energy use"
              : "Operating modes"}
      </h2>
      {plug && (
        <p>
          Connected appliances are excluded.{" "}
          {isPlug(profile) &&
            profile.deviceSpecs?.maxLoadWatts == null &&
            "This profile has no load rating."}
        </p>
      )}
      {constant && <p>Based on continuous use. Monthly use assumes 730 hours.</p>}
      {vacuum && <p>Standby covers the fully charged robot resting on its idle dock.</p>}
      {daily && (
        <p>Daily costs assume 24 hours in each state. Brief activities cost less in practice.</p>
      )}
      {profile.deviceType === DeviceType.COVER && <p>Excludes the connected motor.</p>}
      {rows.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>{constant ? "Period" : "State"}</th>
              {!constant && <th>Power</th>}
              {!daily && <th>{constant ? "Energy" : "kWh / yr"}</th>}
              <th>{constant ? "Cost" : daily ? "Cost / day" : "Cost / yr"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const kwh = (row.watts * row.hours) / 1000;

              return (
                <tr key={i}>
                  <td>{row.label}</td>
                  {!constant && <td>{watts(row.watts)}</td>}
                  {!daily && (
                    <td>
                      {kwh.toFixed(2)}
                      {constant ? " kWh" : ""}
                    </td>
                  )}
                  <td>{tariff.ready && tariff.operatingCost(kwh)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {schedule != null && (
        <div className="pc-schedule">
          <label>
            Switched on per day <b>{hours} h</b>
            <input
              type="range"
              min="0"
              max="24"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.valueAsNumber)}
            />
          </label>
          <div>
            {schedule.toFixed(2)} kWh per year{" "}
            <b>{tariff.ready && tariff.annualCost(schedule) + " / year"}</b>
          </div>
        </div>
      )}
    </section>
  );
};
