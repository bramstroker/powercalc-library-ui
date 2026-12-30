import type { CSSProperties } from "react";

import type { useScenarioParams } from "../../hooks/useScenarioParams";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { annualKwh, hasSwitchStates, isPlug } from "../../utils/energy";
import { dailySchedule, formatEnergy } from "../../utils/energyScenario";
import { DailyHours } from "../shared/DailyHours";
import { PriceField, type Tariff } from "../shared/PriceField";

import { Axis } from "./Axis";
import type { Reading, Sample } from "./powerStates";
import { type profileScenario, shortActivity } from "./profileScenario";
import { useLightSetting } from "./useLightSetting";

const watts = (w: number) => w + " W";
const energyPerPeriod = (average: number) => [
  { label: "Per day", value: (average * 24).toFixed(2) + " Wh" },
  { label: "Per month", value: formatEnergy(annualKwh(average) / 12) },
];

type Props = {
  profile: PowerProfile;
  scenario: ReturnType<typeof profileScenario>;
  tariff: Tariff;
  states: Reading[];
  points: Sample[];
  params: ReturnType<typeof useScenarioParams>;
  variant?: string;
  catalogue: boolean;
  loading: boolean;
  error: boolean;
};

export const EnergyEstimate = ({
  profile,
  tariff,
  states,
  points,
  params,
  scenario,
  variant,
  catalogue,
  loading,
  error,
}: Props) => {
  const { deviceSpecs: specs, typicalPower: typical } = profile;
  const {
    idle,
    constant,
    plug,
    dock,
    light,
    toggle,
    axis,
    modes,
    mode,
    interactive,
    minutes,
    hours,
    count,
    levels,
    level,
    activeLabel,
    activeWatts,
  } = scenario;
  const { searchParams, change } = params;
  const needsVariant = profile.subProfileCount > 0 && !catalogue;
  const unavailable = needsVariant && (error || (!loading && !variant));
  const pending = needsVariant && loading;
  const setting = useLightSetting(
    profile,
    variant,
    light && hours > 0 && !pending && !unavailable,
    searchParams,
  );
  const active = light ? setting.watts : activeWatts;
  const busy = pending || setting.loading;
  const schedule = busy || unavailable ? null : dailySchedule(idle?.watts, active, hours, count);
  const facts: { label: string; value: string; note?: string }[] = [];
  if (idle)
    facts.push({
      label: idle.label,
      value: watts(idle.watts),
      note:
        profile.standbyPowerEstimated && typical == null && !constant
          ? "estimated, not measured"
          : undefined,
    });
  if (typical != null) facts.push(...energyPerPeriod(typical));
  if (hasSwitchStates(profile))
    facts.push({ label: "Switch on", value: watts(profile.standbyPowerOn!) });
  const away = states.find((row) => row.label === "Robot away");
  if (away) facts.push({ label: "Empty dock", value: watts(away.watts) });
  const peak = points.length ? Math.max(...points.map((p) => p.watts)) : profile.maxPower;
  if (peak != null && !plug && peak !== idle?.watts && (!dock || points.length))
    facts.push({
      label: dock ? "Charging peak" : light && needsVariant ? "Profile peak" : "Max power",
      value: watts(peak),
    });
  if (specs?.lumens) facts.push({ label: "Light output", value: specs.lumens + " lm" });
  else if (specs?.maxLoadWatts != null)
    facts.push({ label: "Maximum load", value: watts(specs.maxLoadWatts) });
  else if (plug && specs?.powerMonitoring != null)
    facts.push({ label: "Power monitoring", value: specs.powerMonitoring ? "Yes" : "No" });
  else if (states.length > 1 && !plug)
    facts.push({ label: "States", value: String(states.length) });
  else if (constant) facts.push(...energyPerPeriod(constant.watts));
  else if (points.length > 1)
    facts.push({ label: "Measured settings", value: String(points.length) });
  else if (profile.subProfileCount)
    facts.push({ label: "Subprofiles", value: String(profile.subProfileCount) });
  if (!facts.length && !states.length && !interactive) return null;
  const visible = facts.slice(0, 3);
  const hasAnnual = interactive || idle != null;
  const hasTariff = hasAnnual || states.length > 0;
  // Reserve the price field and its source before the browser receives their markup.
  const layout = {
    "--pc-fact-columns": [
      ...visible.map(() => "minmax(0, 1fr)"),
      hasAnnual && "minmax(0, 1.4fr)",
      hasTariff && "calc(10rem + 2 * clamp(12px, 1.8vw, 26px))",
    ]
      .filter(Boolean)
      .join(" "),
    "--pc-fact-row": hasTariff ? "minmax(5.5rem, auto)" : undefined,
  } as CSSProperties;
  return (
    <section className="pc-energy" aria-label="Energy use">
      <div className="pc-facts" aria-busy={!tariff.ready} style={layout}>
        {visible.map(({ label, value, note }) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
            {note && <small>{note}</small>}
          </div>
        ))}
        {hasAnnual && (
          <div className="pc-year" aria-busy={busy} aria-live="polite" aria-atomic="true">
            <small>
              {typical != null
                ? "Typical annual use"
                : count > 1
                  ? "Year · " + count + " lights"
                  : "Annual estimate"}
            </small>
            <strong>
              {schedule ? formatEnergy(schedule.total) : "—"}{" "}
              <span>{schedule ? tariff.cost(schedule.total) : "—"}</span>
            </strong>
          </div>
        )}
        {hasTariff && <PriceField tariff={tariff} />}
      </div>
      {(hasAnnual || dock) && (
        <div className={toggle ? "pc-assumption pc-switch" : "pc-assumption"}>
          {interactive && (
            <div className="pc-settings">
              {minutes ? (
                <label>
                  {activeLabel} per day <b>{Math.round(hours * 60)} min</b>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={Math.round(hours * 60)}
                    onChange={(e) => change("minutes", e.target.value, "0")}
                  />
                </label>
              ) : (
                <DailyHours
                  presets={toggle}
                  label={toggle ? "Switched on" : activeLabel}
                  hours={hours}
                  change={(h) => change("hours", String(h), toggle ? "24" : "0")}
                />
              )}
              {light && (
                <label>
                  Number of lights
                  <select value={count} onChange={(e) => change("count", e.target.value, "1")}>
                    {Array.from({ length: 99 }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </select>
                </label>
              )}
              {light && setting.level != null && (
                <Axis
                  name="Light brightness"
                  values={setting.levels}
                  value={setting.level}
                  unit="%"
                  change={(n) => change("brightness", String(Number(n.toFixed(3))))}
                />
              )}
              {light && setting.kelvin != null && (
                <Axis
                  name="Color temperature"
                  values={setting.temperatures}
                  value={setting.kelvin}
                  unit=" K"
                  change={(n) => change("kelvin", String(n))}
                />
              )}
              {setting.hue != null && (
                <Axis
                  name="Light hue"
                  values={setting.hues}
                  value={setting.hue}
                  unit="°"
                  change={(n) => change("hue", String(n))}
                />
              )}
              {setting.saturation != null && (
                <Axis
                  name="Light saturation"
                  values={setting.saturations}
                  value={setting.saturation}
                  unit="%"
                  change={(n) => change("saturation", String(n))}
                />
              )}
              {axis && level != null && (
                <Axis
                  name={axis}
                  values={levels}
                  value={level}
                  unit="%"
                  change={(n) => change("level", String(n))}
                />
              )}
              {modes.length > 1 && (
                <label>
                  Operating mode
                  <select value={mode.label} onChange={(e) => change("mode", e.target.value)}>
                    {modes.map((m) => (
                      <option key={m.label}>{m.label}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          <div className="pc-summary">
            <div>
              {busy ? (
                "Loading measurements…"
              ) : unavailable ? (
                "Subprofile measurements unavailable."
              ) : typical != null ? (
                <>
                  <b>Estimated 24-hour average.</b> {profile.typicalPowerDescription}
                </>
              ) : constant ? (
                "Continuous use · 24 h/day."
              ) : (
                <>
                  {hours > 0 && active != null && (
                    <>
                      <b>
                        {activeLabel} · {watts(active)}
                      </b>
                      {light && count > 1 && " each"} ·{" "}
                      {minutes ? Math.round(hours * 60) + " min" : hours + " h"}/day.{" "}
                    </>
                  )}
                  {hours < 24 &&
                    (idle ? (
                      <>
                        {idle.label} · {Number((24 - hours).toFixed(2))} h/day.{" "}
                      </>
                    ) : (
                      "No idle reading for the remaining hours. "
                    ))}
                  {hours > 0 && active == null && "Active power unavailable. "}
                  {light &&
                    (hours === 0
                      ? "Set time on to include active use."
                      : setting.atPeak
                        ? "No usable dimming curve. Assumes the measured maximum while on."
                        : setting.level != null && (
                            <>
                              Uses the nearest measured brightness
                              {setting.kelvin && " at " + setting.kelvin + " K"}
                              {setting.hue != null &&
                                " at " +
                                  setting.hue +
                                  "° hue and " +
                                  setting.saturation +
                                  "% saturation"}
                              .
                            </>
                          ))}
                  {plug && "Excludes connected appliances."}
                  {dock &&
                    (idle
                      ? "Only the listed dock states are included."
                      : "No docked standby reading. Annual use is unavailable.")}
                </>
              )}
            </div>
            {catalogue && (
              <div>
                Uses base readings from the comparison.{" "}
                <button type="button" className="pc-invite" onClick={() => change("basis", "")}>
                  Use selected subprofile
                </button>
              </div>
            )}
            {schedule && hours > 0 && hours < 24 && idle && (
              <details>
                <summary>Annual breakdown</summary>
                {[
                  { label: activeLabel, kwh: schedule.active },
                  { label: idle.label, kwh: schedule.idle },
                ].map(({ label, kwh }) => (
                  <div key={label}>
                    {label} · {formatEnergy(kwh)} · {tariff.cost(kwh)}
                    {schedule.total > 0 && " · " + Math.round((100 * kwh) / schedule.total) + "%"}
                  </div>
                ))}
              </details>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export const OperatingCosts = ({
  profile,
  states,
  tariff,
  scenario,
}: Pick<Props, "profile" | "states" | "tariff" | "scenario">) => {
  const { constant, plug, dock, hours, toggle } = scenario;
  const brief = shortActivity(profile.deviceType);
  const rows = constant
    ? [
        { label: "Day", hours: 24 },
        { label: "Month", hours: 730 },
      ].map((r) => ({ ...r, watts: constant.watts }))
    : states.map((r) => ({
        ...r,
        hours: toggle ? (r.label === "On" ? hours : 24 - hours) : brief ? 1 / 60 : 1,
      }));
  return (
    <section className="pc-costs">
      <h2>
        {plug
          ? "Device consumption"
          : dock
            ? "Power at the dock"
            : constant
              ? "Continuous energy use"
              : "Operating modes"}
      </h2>
      {isPlug(profile) && profile.deviceSpecs?.maxLoadWatts == null && (
        <p>This profile has no load rating.</p>
      )}
      {constant && <p>Monthly use assumes 730 hours.</p>}
      {dock && <p>Standby covers the fully charged robot resting on its idle dock.</p>}
      {profile.deviceType === DeviceType.COVER && <p>Excludes the connected motor.</p>}
      <table>
        <thead>
          <tr>
            <th>{constant ? "Period" : "State"}</th>
            <th>{constant ? "Energy" : "Power"}</th>
            {toggle && <th>Time / day</th>}
            <th>
              {constant ? "Cost" : toggle ? "Cost / month" : brief ? "Cost / min" : "Cost / hour"}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const kwh = toggle
              ? annualKwh(row.watts, row.hours) / 12
              : (row.watts * row.hours) / 1000;
            return (
              <tr key={i}>
                <td>{row.label}</td>
                <td>{constant ? formatEnergy(kwh) : watts(row.watts)}</td>
                {toggle && <td>{row.hours} h</td>}
                <td>{tariff.ready && tariff.cost(kwh)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
};
