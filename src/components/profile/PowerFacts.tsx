import BoltOutlinedIcon from "@mui/icons-material/BoltOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { ClickAwayListener, Tooltip } from "@mui/material";
import { type CSSProperties, useState } from "react";

import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { hasSwitchStates, isPlug } from "../../utils/energy";

import type { profileScenario } from "./profileScenario";

type Fact = { label: string; value: string; help: string; estimated?: boolean };

const FactLabel = ({ label, help }: Pick<Fact, "label" | "help">) => {
  const [open, setOpen] = useState(false);
  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Tooltip
        title={help}
        describeChild
        arrow
        placement="top"
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        disableTouchListener
      >
        <button
          type="button"
          className="pc-definition"
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
        >
          {label}
          <InfoOutlinedIcon />
        </button>
      </Tooltip>
    </ClickAwayListener>
  );
};

type Props = {
  profile: PowerProfile;
  scenario: ReturnType<typeof profileScenario>;
};

export const PowerFacts = ({ profile, scenario }: Props) => {
  const { states, points, idle, constant, dock, plug, light, model } = scenario;
  const { deviceSpecs: specs, typicalPower, standbyPower, standbyPowerEstimated } = profile;
  const facts: Fact[] = [];
  const watts = (label: string, value: number, help: string, estimated = false) =>
    facts.push({ label, value: value + " W", help, estimated });
  if (typicalPower != null)
    watts(
      "Typical power",
      typicalPower,
      "Estimated average power over a representative 24-hour day, including inactive periods.",
    );
  else if (model.kind === "constant")
    watts(
      "Average power",
      model.idle.watts,
      "Power used while this device runs continuously. The estimate assumes 24 hours a day.",
    );
  if (model.kind === "dual") {
    for (const reading of [model.active, model.idle])
      watts(reading.label, reading.watts, "Power used while the device is in this mode.");
  } else if (standbyPower != null && !constant) {
    if (plug)
      watts(
        "Switch off",
        standbyPower,
        "Power used by the switch itself while the output is off.",
        standbyPowerEstimated,
      );
    else if (dock)
      watts(
        "Docked standby",
        standbyPower,
        "Power used by the dock with the fully charged robot resting on it.",
        standbyPowerEstimated,
      );
    else
      watts(
        "Standby",
        standbyPower,
        "Power the device still uses when it is off or idle but connected to electricity.",
        standbyPowerEstimated,
      );
  } else if (!constant && typicalPower == null && idle)
    watts(
      idle.label,
      idle.watts,
      "Power used while the device is ready and waiting between tasks.",
    );
  if (hasSwitchStates(profile))
    watts(
      "Switch on",
      profile.standbyPowerOn!,
      "Power used by the switch itself with the output on. Connected appliances are excluded.",
    );
  if (model.kind === "multiSwitch")
    watts(
      "Per active relay",
      model.perRelay,
      "Extra power for each relay that is switched on, in addition to standby.",
    );
  const away = states.find((r) => r.label === "Robot away");
  if (away)
    watts("Empty dock", away.watts, "Power drawn by the charging station while the robot is away.");
  const peak = points.length ? Math.max(...points.map((p) => p.watts)) : profile.maxPower;
  if (
    peak != null &&
    peak > 0 &&
    !plug &&
    !constant &&
    peak !== idle?.watts &&
    (model.kind !== "dual" || peak !== model.active.watts) &&
    (!dock || points.length)
  ) {
    if (dock)
      watts(
        "Charging peak",
        peak,
        "Highest power recorded during charging. Power changes as the battery fills.",
      );
    else if (light && profile.subProfileCount)
      watts(
        "Profile peak",
        peak,
        "Highest power in the full profile. The selected variant may use less.",
      );
    else
      watts(
        "Measured max",
        peak,
        "Highest power recorded in this profile’s measurements. It can differ from the manufacturer’s rating.",
      );
  }
  if (specs?.ratedPower != null)
    watts(
      "Rated power",
      specs.ratedPower,
      "Power specified by the manufacturer under rated operating conditions. Actual power depends on the settings.",
    );
  if (specs?.lumens != null)
    facts.push({
      label: "Light output",
      value: specs.lumens + " lm",
      help: "The amount of visible light specified by the manufacturer, in lumens (lm).",
    });
  if (specs?.maxLoadWatts != null)
    watts(
      "Maximum load",
      specs.maxLoadWatts,
      "Manufacturer’s limit for the connected load. This is separate from the device’s own power use.",
    );
  if (!constant && !plug && !dock && !light && !points.length && scenario.modes.length > 0) {
    const values = scenario.modes.map((m) => m.watts);
    const low = Math.min(...values),
      high = Math.max(...values);
    if (peak !== high || low !== high)
      facts.push({
        label: low === high ? "Active power" : "Active range",
        value: (low === high ? low : low + " – " + high) + " W",
        help: "Power used in the available operating modes while the device is active.",
      });
  }
  if (points.length > 1 && facts.length < 4)
    facts.push({
      label: "Measured settings",
      value: String(points.length),
      help: "Number of measured points in the power curve for this profile.",
    });
  return (
    <section className="pc-card pc-specs" aria-labelledby="pc-power">
      <h2 id="pc-power">
        <BoltOutlinedIcon />
        Power consumption
      </h2>
      {facts.length > 0 && (
        <dl style={{ "--fact-columns": Math.min(facts.length, 4) } as CSSProperties}>
          {facts.map(({ label, value, help, estimated }) => (
            <div key={label}>
              <dt>
                <FactLabel label={label} help={help} />
              </dt>
              <dd>
                {value}
                {estimated && <small>estimated, not measured</small>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {profile.description && <p>{profile.description}</p>}
      {!facts.length && !states.length && (
        <div className="pc-power-context">
          {!profile.description?.trim() && (
            <p>
              Powercalc estimates consumption from the current device state in Home Assistant. This
              profile has no single power reading.
            </p>
          )}
          {!!profile.inputLabels?.length && (
            <>
              <h3>Settings used by Powercalc</h3>
              <ul>
                {profile.inputLabels.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      {model.kind === "light" && model.assembly && (
        <p>Includes the driver and the lights in the selected setup.</p>
      )}
      {dock && (
        <p>
          Standby covers the fully charged robot resting on its idle dock. Charging is excluded from
          the estimate.
        </p>
      )}
      {profile.deviceType === DeviceType.COVER ? (
        <p>Excludes the connected motor.</p>
      ) : (
        (plug ||
          profile.onlySelfUsage ||
          model.kind === "multiSwitch" ||
          (model.kind === "light" && model.features.length > 0)) && (
          <p>
            Excludes connected appliances.
            {isPlug(profile) && specs?.maxLoadWatts == null && " This profile has no load rating."}
          </p>
        )
      )}
    </section>
  );
};
