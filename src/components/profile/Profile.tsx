import { Tab, Tabs } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { Link, useLocation } from "react-router";

import type { Summary } from "../../api/analytics.api";
import { subProfileLinks } from "../../api/profileDetails.api";
import { comparisons } from "../../config/comparisons.mjs";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { profileJsonQuery, profileFilesQuery } from "../../queries/profileDetails.query";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { comparisonGroup, hasSwitchStates, type DeviceLink } from "../../utils/energy";
import { mainsVoltageBand } from "../../utils/libraryFiltering";
import { typicalPowerFields } from "../../utils/profileMappers";
import {
  profileHeading,
  humanizeIdentifier,
  connectivityLabel,
} from "../../utils/profilePresentation";
import type { ResourceLink } from "../../utils/profileResources";
import { manufacturerPath, deviceTypePath } from "../../utils/urlSlugs.mjs";
import { ManufacturerLogo } from "../manufacturer/logo/ManufacturerLogo";

import { FilterLink } from "./attributes/ProfileAttributeGrid";
import attributeStyles from "./attributes/ProfileAttributeGrid.css?inline";
import { EnergyEstimate, OperatingCosts } from "./EnergyEstimate";
import { ExternalResources } from "./ExternalResources";
import { calibration, operatingStates, power, record } from "./powerStates";
import styles from "./Profile.css?inline";
import { DeviceDetails, ProfileAttributesTab } from "./ProfileAttributesTab";
import { ProfileMetrics } from "./ProfileMetrics";
import { ProfileSetup } from "./ProfileSetup";

const Json = lazy(() => import("./ProfileDetailTabs").then((m) => ({ default: m.ProfileJsonTab })));
const Graphs = lazy(() =>
  import("./ProfileDetailTabs").then((m) => ({ default: m.ProfilePlotsTab })),
);

type Props = {
  profile: PowerProfile;
  summary: Summary;
  related: DeviceLink[];
  resources: ResourceLink[];
};
export const Profile = (props: Props) => (
  <ProfilePage key={props.profile.manufacturer.dirName + "/" + props.profile.modelId} {...props} />
);

const useProfileData = (profile: PowerProfile, requested: string | null) => {
  const hasSubs = profile.subProfileCount > 0;
  const base = useQuery({
    ...profileJsonQuery(profile),
    enabled:
      hasSubs ||
      (!hasSwitchStates(profile) && profile.calculationStrategy !== CalculationStrategy.LUT),
    retry: false,
  });
  const files = useQuery({ ...profileFilesQuery(profile), enabled: hasSubs, retry: false });
  const links = subProfileLinks(files.data ?? []);
  const names = links.map((link) => link.path.split("/")[0]);
  const preferred = record(base.data?.sub_profile_select).default;
  const selected =
    names.find((name) => name === requested) ??
    names.find((name) => name === preferred) ??
    (base.isLoading ? undefined : names[0]);
  const url = links.find((link) => link.path === selected + "/model.json")?.url;
  const sub = useQuery({
    queryKey: ["profile-variant", url],
    enabled: !!url,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!url) throw new Error("Missing subprofile");
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error("Failed to load subprofile");
      return record(await response.json());
    },
  });
  const config = { ...base.data, ...sub.data };
  const typicalSource = sub.data?.typical_power != null ? sub.data : base.data;
  const effective = {
    ...profile,
    ...typicalPowerFields(typicalSource?.typical_power, typicalSource?.typical_power_description),
    standbyPower: power(config.standby_power) ?? profile.standbyPower,
    standbyPowerOn: power(config.standby_power_on) ?? profile.standbyPowerOn,
  };
  return {
    names,
    selected,
    config,
    variant: sub.data,
    effective,
    loading: base.isLoading || files.isLoading || sub.isLoading,
    error: base.isError || files.isError || sub.isError,
  };
};

const ProfilePage = ({ profile, summary, related, resources }: Props) => {
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const tariff = useElectricityPrice();
  const location = useLocation();
  const back = location.state?.libraryPath;
  const results =
    typeof back === "string" && back.startsWith("/") && !back.startsWith("//") && back !== "/";
  const { names, selected, config, variant, effective, error, loading } = useProfileData(
    profile,
    searchParams.get("variant"),
  );
  const { manufacturer, modelId, calculationStrategy: strategy, usageStats } = profile;
  const points = calibration(config);
  const states = operatingStates(effective, config);
  const light = strategy === CalculationStrategy.LUT;
  const graphs =
    light ||
    (!hasSwitchStates(profile) &&
      (strategy === CalculationStrategy.LINEAR || strategy === CalculationStrategy.COMPOSITE));
  const tabs = [
    { key: "power", label: "Power" },
    ...(graphs ? [{ key: "graphs", label: "Graphs" }] : []),
    { key: "attributes", label: "Measurement details" },
    { key: "json", label: "JSON" },
  ];
  const tab = searchParams.get("tab");
  const selectedTab =
    tabs.find((t) => t.key === (tab === "sub-profiles" ? "json" : tab))?.key ?? "power";
  const group = comparisonGroup(effective);
  const { product, hasModel } = profileHeading(profile);
  const open = (tab: string) => updateSearchParams({ tab: tab === "power" ? null : tab });
  const brandPath = manufacturerPath(manufacturer.dirName);
  const pending = <p role="status">Loading profile details…</p>;
  return (
    <article className="pc-profile">
      <style>{styles + attributeStyles}</style>
      <noscript>
        <style>
          {
            "#pc-panel-attributes[hidden]{display:block}.pc-panels .MuiTabs-root,.pc-variant{display:none}"
          }
        </style>
      </noscript>
      {results && (
        <Link className="pc-results" to={back}>
          <span aria-hidden="true">←</span> Back to results
        </Link>
      )}
      <div className="pc-identity">
        <Link
          className="pc-brand"
          aria-label={"View all " + manufacturer.fullName + " profiles"}
          to={brandPath}
        >
          <ManufacturerLogo manufacturer={manufacturer} size={44} plate />
        </Link>
        <div className="pc-title">
          <h1>
            {product}
            {!hasModel && (
              <>
                {" "}
                <span className="pc-model">({modelId})</span>
              </>
            )}
          </h1>
          <div className="pc-meta">
            <Link to={deviceTypePath(profile.deviceType)}>
              {humanizeIdentifier(profile.deviceType)}
            </Link>
            {profile.deviceSpecs?.connectivity?.map((value) => (
              <FilterLink key={value} filterKey="connectivity" label="Connectivity" value={value}>
                {connectivityLabel(value)}
              </FilterLink>
            ))}
            {profile.mainsVoltage != null && (
              <FilterLink
                filterKey="mainsVoltage"
                value={mainsVoltageBand(profile.mainsVoltage)}
                label="Mains voltage"
              >
                {profile.mainsVoltage} V
              </FilterLink>
            )}
          </div>
          <a className="pc-usage-jump" href="#community">
            {usageStats.available !== false && usageStats.installationCount > 0
              ? usageStats.installationCount + " installations · "
              : ""}
            Community usage ↓
          </a>
        </div>
        <ProfileSetup profile={profile} selected={selected} />
      </div>
      <EnergyEstimate profile={effective} states={states} points={points} tariff={tariff} />
      <div className="pc-columns">
        <div className="pc-panels">
          <Tabs
            aria-label="Profile sections"
            value={selectedTab}
            onChange={(_, key: string) => open(key)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            indicatorColor="secondary"
          >
            {tabs.map((t) => (
              <Tab
                key={t.key}
                label={t.label}
                value={t.key}
                id={"pc-tab-" + t.key}
                aria-controls={"pc-panel-" + t.key}
              />
            ))}
          </Tabs>
          {/* The catalogue knows the count before the file list and preferred variant arrive. */}
          {profile.subProfileCount > 0 && (
            <label className="pc-variant">
              Subprofile{" "}
              <select
                disabled={!selected}
                value={selected ?? ""}
                onChange={(e) => updateSearchParams({ variant: e.target.value })}
              >
                {!selected && <option value="">{loading ? "Loading…" : "Unavailable"}</option>}
                {names.map((name) => (
                  <option key={name} value={name}>
                    {humanizeIdentifier(name)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {error && <p role="status">Some profile details could not be loaded.</p>}
          {tabs.map(({ key }) => (
            <div
              role="tabpanel"
              key={key}
              hidden={selectedTab !== key}
              id={"pc-panel-" + key}
              aria-labelledby={"pc-tab-" + key}
            >
              {key === "attributes" ? (
                <ProfileAttributesTab profile={effective} />
              ) : key === "power" ? (
                <>
                  {states.length > 0 && profile.description && (
                    <p className="pc-device-description">{profile.description}</p>
                  )}
                  {states.length ? (
                    <OperatingCosts
                      key={selected}
                      profile={effective}
                      states={states}
                      tariff={tariff}
                    />
                  ) : (
                    <PowerOverview profile={effective} graphs={graphs} open={open} />
                  )}
                </>
              ) : (
                selectedTab === key && (
                  <Suspense fallback={pending}>
                    {key === "json" ? (
                      <Json profile={profile} variant={variant} name={selected} />
                    ) : loading ? (
                      pending
                    ) : (
                      <Graphs
                        key={selected}
                        profile={profile}
                        points={points}
                        subProfile={selected}
                      />
                    )}
                  </Suspense>
                )
              )}
            </div>
          ))}
          {group && (
            <Link className="pc-compare" to={"/compare/" + group}>
              Compare {group === "smart-plugs" ? "smart plugs" : comparisons[group].label} →
            </Link>
          )}
        </div>
        <aside className="pc-sidebar">
          <ProfileMetrics profile={profile} summary={summary} />
          <DeviceDetails profile={profile} />
          <ExternalResources links={resources} />
        </aside>
      </div>
      {related.length > 0 && (
        <section className="pc-related">
          <h2>Related devices</h2>
          {related.map((d) => (
            <Link key={d.path} to={d.path}>
              {d.brand} · {d.model}
              <small>
                {d.name}{" "}
                {d.standby != null &&
                  " · " + d.standby + " W standby" + (d.estimated ? " (estimated)" : "")}
              </small>
            </Link>
          ))}
        </section>
      )}
    </article>
  );
};

const PowerOverview = ({
  profile,
  graphs,
  open,
}: {
  profile: PowerProfile;
  graphs: boolean;
  open: (key: string) => void;
}) => {
  const levels = [
    { label: "Standby", watts: profile.standbyPower },
    { label: "Maximum", watts: profile.maxPower },
    { label: "Rated power", watts: profile.deviceSpecs?.ratedPower },
  ].filter((r): r is { label: string; watts: number } => r.watts != null);
  const limit = Math.max(1, ...levels.map((r) => r.watts));
  return (
    <section className="pc-overview">
      <h2>Power consumption</h2>
      {profile.description && <p>{profile.description}</p>}
      {levels.length > 0 ? (
        <div>
          {levels.map((r) => (
            <div className="pc-bar" key={r.label}>
              <span>{r.label}</span>
              <span>
                <span style={{ width: (r.watts / limit) * 100 + "%" }} />
              </span>
              <b>{r.watts} W</b>
            </div>
          ))}
        </div>
      ) : (
        <div className="pc-power-context">
          {!profile.description?.trim() && (
            <p>
              Powercalc estimates consumption from the current device state in Home Assistant.
              {profile.typicalPower == null && " This profile has no single power reading."}
            </p>
          )}
          {!!profile.inputLabels?.length && (
            <>
              <h3>Settings used by Powercalc</h3>
              <ul>
                {profile.inputLabels.map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
      {profile.deviceType === DeviceType.VACUUM_ROBOT && (
        <p>Standby covers the fully charged robot resting on its idle dock.</p>
      )}
      {profile.onlySelfUsage && <p>Power figures exclude connected appliances.</p>}
      {profile.standbyPower != null && profile.typicalPower == null && (
        <p>Annual standby consumption assumes 24 hours a day in standby and excludes active use.</p>
      )}
      {graphs ? (
        <button type="button" className="pc-invite" onClick={() => open("graphs")}>
          Explore power graphs →
        </button>
      ) : (
        <button type="button" className="pc-invite" onClick={() => open("attributes")}>
          View measurement details →
        </button>
      )}
    </section>
  );
};
