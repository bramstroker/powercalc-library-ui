import CalculateOutlinedIcon from "@mui/icons-material/CalculateOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

import type { useScenarioParams } from "../../hooks/useScenarioParams";
import { ColorMode } from "../../types/ColorMode";
import type { PowerProfile } from "../../types/PowerProfile";
import { annualKwh } from "../../utils/energy";
import { formatEnergy } from "../../utils/energyScenario";
import { PriceField, type Tariff } from "../shared/PriceField";

import { shortActivity } from "./calculatorModel";
import { EnergySlider } from "./EnergySlider";
import { PowerFacts } from "./PowerFacts";
import { type ChartControls, type profileScenario, scenarioEnergy } from "./profileScenario";
import type { useLightSetting } from "./useLightSetting";

type Props = {
  profile: PowerProfile;
  scenario: ReturnType<typeof profileScenario>;
  tariff: Tariff;
  params: ReturnType<typeof useScenarioParams>;
  catalogue: boolean;
  pending: boolean;
  unavailable: boolean;
  setting: ReturnType<typeof useLightSetting>;
  controls?: ChartControls;
};

const MeasuredSlider = ({
  label,
  values,
  value,
  unit,
  change,
  tone,
}: {
  label: string;
  values: number[];
  value?: number;
  unit: string;
  change: (n: number) => void;
  tone?: string;
}) =>
  value != null &&
  values.length > 1 && (
    <EnergySlider
      label={label}
      max={values.length - 1}
      value={values.indexOf(value)}
      display={value + unit}
      change={(i) => change(values[i])}
      tone={tone}
    />
  );

const Settings = ({ scenario, params, controls, setting, tariff, profile, catalogue }: Props) => {
  const {
    model,
    activeLabel,
    light,
    toggle,
    axis,
    level,
    levels,
    count,
    modes,
    mode,
    minutes,
    hours,
    defaultHours,
    defaultMinutes,
    interactive,
    constant,
    idle,
  } = scenario;
  const { change } = params;
  const setHours = (n: number) => change("hours", String(n), String(defaultHours));
  const { kelvin, temperatures, hue, hues, saturation, saturations } = setting;
  // Match useLightSetting's preference for white or brightness curves when both exist.
  const colorOnly =
    light &&
    profile.colorModes.includes(ColorMode.HS) &&
    !profile.colorModes.includes(ColorMode.COLOR_TEMP) &&
    !profile.colorModes.includes(ColorMode.BRIGHTNESS);
  return (
    <div
      className={scenario.multiple ? "pc-inputs pc-light-inputs" : "pc-inputs"}
      data-hs={colorOnly || undefined}
    >
      {interactive ? (
        <>
          {model.kind === "multiSwitch" && (
            <label className="pc-mode">
              Relays switched on together
              <input
                type="number"
                min={1}
                max={model.limit ?? 99}
                value={params.searchParams.get("relays") === "" ? "" : scenario.relays}
                onChange={(e) => {
                  if (e.target.value === "") params.updateSearchParams({ relays: "" });
                  else if (e.target.validity.valid)
                    change("relays", String(e.target.valueAsNumber), "1");
                }}
                onBlur={(e) => {
                  if (!e.target.value) change("relays", "");
                }}
              />
              <small>Count only relays on this device. Standby is included all day.</small>
            </label>
          )}
          {model.kind === "light" && model.effects.length > 0 && (
            <label className="pc-mode">
              Lighting mode
              <select
                value={scenario.lookup ? "" : activeLabel}
                onChange={(e) => change("mode", e.target.value)}
              >
                <option value="">Normal</option>
                {model.effects.map((effect) => (
                  <option key={effect.label}>{effect.label}</option>
                ))}
              </select>
            </label>
          )}
          {minutes ? (
            <EnergySlider
              label={activeLabel + " per day"}
              max={60}
              value={Math.round(hours * 60)}
              display={Math.round(hours * 60) + " min"}
              change={(n) => change("minutes", String(n), String(defaultMinutes))}
            />
          ) : (
            <EnergySlider
              label={(toggle ? "Switched on" : activeLabel) + " per day"}
              max={24}
              step={0.5}
              value={hours}
              display={hours + " h"}
              change={setHours}
            />
          )}
          {model.kind === "dual" && (
            <small>
              {model.idle.label} · {24 - hours} h per day
            </small>
          )}
          {toggle && (
            <div className="pc-modes pc-presets">
              {[0, 8, 24].map((h) => (
                <button
                  type="button"
                  key={h}
                  aria-pressed={hours === h}
                  onClick={() => setHours(h)}
                >
                  {h} h
                </button>
              ))}
            </div>
          )}
          {scenario.lookup &&
            (setting.loading ? (
              <p className="pc-loading" role="status">
                Loading measurements…
              </p>
            ) : controls ? (
              <>
                <EnergySlider
                  label="Brightness"
                  tone="brightness"
                  min={1}
                  max={100}
                  value={controls.position}
                  display={controls.position + "%"}
                  change={controls.setPosition}
                />
                <MeasuredSlider
                  label="Color temperature"
                  tone="kelvin"
                  values={temperatures}
                  value={kelvin}
                  unit=" K"
                  change={(n) => change("kelvin", String(n))}
                />
                <MeasuredSlider
                  label="Light hue"
                  values={hues}
                  value={hue}
                  unit="°"
                  change={(n) => change("hue", String(n))}
                />
                <MeasuredSlider
                  label="Light saturation"
                  values={saturations}
                  value={saturation}
                  unit="%"
                  change={(n) => change("saturation", String(n))}
                />
                {hue != null && (
                  <small>
                    Uses {hue}° hue and {saturation}% saturation.
                  </small>
                )}
              </>
            ) : (
              hours > 0 &&
              setting.atPeak && (
                <p>No usable dimming curve. Assumes the measured maximum while on.</p>
              )
            ))}
          {axis && controls && (
            <MeasuredSlider
              label={axis}
              values={levels}
              value={level}
              unit="%"
              change={controls.setPosition}
            />
          )}
          {scenario.features.length > 0 && (
            <div className="pc-mode">
              <small>Extra power during the selected hours only</small>
              {scenario.features.map((feature) => (
                <label key={feature.key}>
                  <input
                    type="checkbox"
                    checked={scenario.enabled.includes(feature)}
                    onChange={(event) =>
                      change(
                        "features",
                        scenario.features
                          .filter((f) =>
                            f === feature ? event.target.checked : scenario.enabled.includes(f),
                          )
                          .map((f) => f.key)
                          .join(","),
                      )
                    }
                  />{" "}
                  {feature.label} (+{feature.watts} W)
                </label>
              ))}
            </div>
          )}
          {scenario.fanModes.length === 1 && !scenario.features.length && (
            <small>
              {scenario.fanModes[0] === "Fan only"
                ? "Fan only, with optional features off."
                : "Mode · " + scenario.fanModes[0]}
            </small>
          )}
          {scenario.fanModes.length > 1 && (
            <label className="pc-mode">
              Fan mode
              <select
                value={
                  scenario.fanModes.find((mode) => mode === params.searchParams.get("fan")) ??
                  scenario.fanModes[0]
                }
                onChange={(e) => change("fan", e.target.value, scenario.fanModes[0])}
              >
                {scenario.fanModes.map((mode) => (
                  <option key={mode}>{mode}</option>
                ))}
              </select>
            </label>
          )}
          {modes.length > 1 && (
            <label className="pc-mode">
              Operating mode
              <select value={mode?.label} onChange={(e) => change("mode", e.target.value)}>
                {modes.map((m) => (
                  <option key={m.label}>{m.label}</option>
                ))}
              </select>
            </label>
          )}
        </>
      ) : (
        <div>
          {profile.typicalPower != null ? (
            <>
              <b>Estimated 24-hour average</b>
              {profile.typicalPowerDescription && <p>{profile.typicalPowerDescription}</p>}
            </>
          ) : constant ? (
            <>
              <b>Continuous energy use</b>
              <p>Powered on 24 hours a day.</p>
            </>
          ) : idle ? (
            <>
              <b>{idle.label} only</b>
              <p>Based on 24 hours a day in this state.</p>
            </>
          ) : (
            <p>Costs are shown per operating mode below.</p>
          )}
        </div>
      )}
      {catalogue && (
        <div>
          Uses base readings from the comparison.{" "}
          <button type="button" className="pc-invite" onClick={() => change("basis", "")}>
            Use selected subprofile
          </button>
        </div>
      )}
      <div className="pc-fields">
        {scenario.multiple && (
          <label>
            Number of lights
            <select value={count} onChange={(e) => change("count", e.target.value, "1")}>
              {Array.from({ length: 99 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
        )}
        <PriceField tariff={tariff} />
      </div>
    </div>
  );
};

const Estimate = ({ scenario, profile, setting, tariff }: Props) => {
  const { idle, hours, minutes, activeLabel, count, interactive, toggle, model } = scenario;
  const { active, energy } = scenarioEnergy(scenario, setting.watts);
  const ownTime = minutes ? Math.round(hours * 60) + " min" : hours + " h";
  const rest = 1440 - Math.round(hours * 60);
  const remaining =
    minutes && rest % 60 ? Math.floor(rest / 60) + " h " + (rest % 60) + " min" : 24 - hours + " h";
  const cost = tariff.cost;
  const breakdown = (duration: string, kwh: number, detail = "") =>
    duration + "/day" + detail + (tariff.ready ? " · " + cost(kwh) + "/yr" : "");
  return (
    <div className="pc-result" aria-live="polite" aria-busy={setting.loading}>
      <h3>
        {profile.typicalPower != null ? "Typical annual use" : "Annual estimate"}
        {count > 1 && " for " + count + " lights"}
      </h3>
      {energy ? (
        <>
          <div className="pc-year">
            <strong>{formatEnergy(energy.total)}</strong> <span>{cost(energy.total)}</span>
          </div>
          <div className="pc-month">{cost(energy.total / 12)} / month</div>
          {interactive ? (
            <>
              <div className="pc-split" aria-hidden="true">
                <div
                  style={{ width: (energy.total ? (energy.active / energy.total) * 100 : 0) + "%" }}
                />
              </div>
              <div className="pc-part">
                <span>{activeLabel}</span>
                <b>{formatEnergy(energy.active)}</b>
              </div>
              <small>
                {breakdown(
                  ownTime,
                  energy.active,
                  hours > 0 && !toggle ? " at " + active + " W" + (count > 1 ? " each" : "") : "",
                )}
              </small>
              {(idle || hours < 24) && (
                <>
                  <div className="pc-part idle">
                    <span>{idle?.label}</span>
                    <b>{formatEnergy(energy.idle)}</b>
                  </div>
                  <small>
                    {breakdown(
                      remaining,
                      energy.idle,
                      model.kind === "dual" ? " at " + model.idle.watts + " W" : "",
                    )}
                  </small>
                </>
              )}
            </>
          ) : (
            <div className="pc-periods">
              <div className="pc-line">
                Per day<b>{((energy.total * 1000) / 365).toFixed(2)} Wh</b>
              </div>
              <div className="pc-line">
                Per month<b>{formatEnergy(energy.total / 12)}</b>
              </div>
            </div>
          )}
        </>
      ) : setting.loading ? (
        <div className="pc-year">
          <strong>—</strong>
          <span>—</span>
        </div>
      ) : (
        <p>
          {hours > 0 && active == null ? "Active power unavailable. " : ""}
          {hours < 24 && !idle && "No idle reading for the remaining hours."}
        </p>
      )}
    </div>
  );
};

export const EnergyEstimate = (props: Props) => {
  const { profile, scenario, tariff, params, pending, unavailable } = props;
  const { states, interactive, idle, constant, toggle, dock } = scenario;
  const annual = interactive || !!idle;
  const modes =
    states.length > 0 &&
    !constant &&
    !toggle &&
    (scenario.modes.length > 1 ||
      !annual ||
      profile.typicalPower != null ||
      (dock && interactive) ||
      scenario.minutes);
  const brief = shortActivity(profile.deviceType);
  return (
    <section className="pc-energy" aria-label="Energy use" aria-busy={!tariff.ready}>
      <PowerFacts {...props} />
      {scenario.light && idle && !pending && !unavailable && (
        <noscript>
          <p className="pc-static">
            {formatEnergy(annualKwh(idle.watts))}/year in standby. Enable JavaScript to estimate
            active use.
          </p>
        </noscript>
      )}
      {pending || unavailable ? (
        <p role="status">
          {pending ? "Loading measurements…" : "Subprofile measurements unavailable."}
        </p>
      ) : (
        (annual || modes) && (
          <section className="pc-card" aria-labelledby="pc-calculator">
            <div className="pc-line">
              <h2 id="pc-calculator">
                <CalculateOutlinedIcon />
                Energy &amp; costs
              </h2>
              {interactive && (
                <button
                  type="button"
                  className="pc-invite"
                  onClick={() =>
                    params.updateSearchParams({
                      brightness: null,
                      hours: null,
                      kelvin: null,
                      count: null,
                      hue: null,
                      saturation: null,
                      level: null,
                      fan: null,
                      mode: null,
                      minutes: null,
                      relays: null,
                      features: null,
                    })
                  }
                >
                  <RestartAltIcon />
                  Reset scenario
                </button>
              )}
            </div>
            <div className={annual ? "pc-calculator" : "pc-rates"}>
              {/* Keep the mobile reading order even while the document is streaming. */}
              {annual && <Estimate {...props} />}
              <Settings {...props} />
            </div>
            {modes && (
              <div className="pc-costs">
                <h3>{dock ? "Power at the dock" : "Operating modes"}</h3>
                <table>
                  <thead>
                    <tr>
                      <th>State</th>
                      <th>Power</th>
                      <th>{brief ? "Cost / min" : "Cost / hour"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {states.map((row, i) => (
                      <tr key={i}>
                        <td>{row.label}</td>
                        <td>{row.watts} W</td>
                        <td>{tariff.ready && tariff.cost(row.watts / (brief ? 60000 : 1000))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )
      )}
    </section>
  );
};
