import { Tab, Tabs } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { Link, useLocation } from "react-router";

import type { Summary } from "../../api/analytics.api";
import { fetchModelFile } from "../../api/profileDetails.api";
import { comparisons } from "../../config/comparisons.mjs";
import { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { useScenarioParams } from "../../hooks/useScenarioParams";
import { profileJsonQuery, profileFilesQuery } from "../../queries/profileDetails.query";
import { CalculationStrategy } from "../../types/CalculationStrategy";
import { DeviceType } from "../../types/DeviceType";
import type { PowerProfile } from "../../types/PowerProfile";
import { comparisonGroup, hasSwitchStates, type DeviceLink } from "../../utils/energy";
import { dailyHours, withPlugHours } from "../../utils/energyScenario";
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
import { calibration, operatingStates, power } from "./powerStates";
import styles from "./Profile.css?inline";
import { DeviceDetails, ProfileAttributesTab } from "./ProfileAttributesTab";
import { ProfileMetrics } from "./ProfileMetrics";
import {
  needsProfileConfig,
  profileVariants,
  selectVariant,
  type ProfilePower,
} from "./profilePower";
import { profileScenario } from "./profileScenario";
import { ProfileSetup } from "./ProfileSetup";

const Json = lazy(() => import("./ProfileDetailTabs").then((m) => ({ default: m.ProfileJsonTab })));
const Graphs = lazy(() =>
  import("./ProfileDetailTabs").then((m) => ({ default: m.ProfilePlotsTab })),
);

type Props = {
  profile: PowerProfile;
  summary: Summary;
  powerData?: ProfilePower;
  related: DeviceLink[];
  resources: ResourceLink[];
};
export const Profile = (props: Props) => (
  <ProfilePage key={props.profile.manufacturer.dirName + "/" + props.profile.modelId} {...props} />
);

const useProfileData = (
  profile: PowerProfile,
  requested: string | null,
  snapshot?: ProfilePower,
) => {
  // A new route or a failed build-time lookup can still use the live APIs.
  const base = useQuery({
    ...profileJsonQuery(profile),
    enabled: !snapshot && needsProfileConfig(profile),
    retry: false,
  });
  const files = useQuery({
    ...profileFilesQuery(profile),
    enabled: !snapshot && profile.subProfileCount > 0,
    retry: false,
  });
  const config = snapshot?.base ?? base.data;
  const variants = snapshot?.variants ?? profileVariants(files.data ?? []);
  const choice =
    !snapshot && base.isLoading && !variants.some((v) => v.name === requested)
      ? undefined
      : selectVariant(variants, config, requested);
  const initial = snapshot?.initial;
  const cached = initial && initial.name === choice?.name ? initial.config : undefined;
  const url = choice?.url;
  const sub = useQuery({
    queryKey: ["profile-variant", url],
    enabled: !!url && !cached,
    retry: false,
    queryFn: ({ signal }) => {
      if (!url) throw new Error("Missing subprofile");
      return fetchModelFile(url, signal);
    },
  });
  const variant = cached ?? sub.data;
  const merged = { ...config, ...variant };
  const typicalSource = variant?.typical_power != null ? variant : config;
  const effective = {
    ...profile,
    ...typicalPowerFields(typicalSource?.typical_power, typicalSource?.typical_power_description),
    standbyPower: power(merged.standby_power) ?? profile.standbyPower,
    standbyPowerOn: power(merged.standby_power_on) ?? profile.standbyPowerOn,
  };
  return {
    names: variants.map((v) => v.name),
    selected: choice?.name,
    config: merged,
    variant,
    effective,
    loading: (!snapshot && (base.isLoading || files.isLoading)) || sub.isLoading,
    error: (!snapshot && (base.isError || files.isError)) || (!cached && sub.isError),
  };
};

const ProfilePage = ({ profile, summary, related, resources, powerData }: Props) => {
  const params = useScenarioParams();
  const { searchParams, updateSearchParams } = params;
  const tariff = useElectricityPrice();
  const location = useLocation();
  const back = location.state?.libraryPath;
  const results =
    typeof back === "string" && back.startsWith("/") && !back.startsWith("//") && back !== "/";
  const { names, selected, config, variant, effective, error, loading } = useProfileData(
    profile,
    searchParams.get("variant"),
    powerData,
  );
  const { manufacturer, modelId, calculationStrategy: strategy, usageStats } = profile;
  const points = calibration(config);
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
  const comparisonPath = "/compare/" + group;
  const catalogue =
    profile.subProfileCount > 0 &&
    hasSwitchStates(profile) &&
    searchParams.get("basis") === "catalogue";
  const estimateProfile = catalogue ? profile : effective;
  const states = operatingStates(estimateProfile, catalogue ? {} : config);
  const scenario = profileScenario(estimateProfile, states, points, searchParams);
  const comparisonLink = results && back.startsWith(comparisonPath + "?") ? back : comparisonPath;
  const hours = dailyHours(searchParams);
  const backToPlugs =
    results &&
    /^\/compare\/(smart-plugs|zigbee-vs-wifi)(?:\?|$)/u.test(back) &&
    group === "smart-plugs";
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
            "#pc-panel-attributes[hidden]{display:block}.pc-panels .MuiTabs-root,.pc-variant,.pc-settings{display:none}"
          }
        </style>
      </noscript>
      {results && (
        <Link className="pc-results" to={backToPlugs ? withPlugHours(back, hours) : back}>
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
        <ProfileSetup
          profile={profile}
          selected={selected}
          names={names}
          loading={loading && !names.length}
          error={error && !names.length}
        />
      </div>
      {/* The catalogue knows the count before the file list and preferred variant arrive. */}
      {profile.subProfileCount > 0 && (
        <label className="pc-variant">
          Subprofile{" "}
          <select
            disabled={!selected}
            value={selected ?? ""}
            onChange={(e) =>
              updateSearchParams({ variant: e.target.value, basis: null, mode: null })
            }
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
      <EnergyEstimate
        profile={estimateProfile}
        states={states}
        scenario={scenario}
        points={points}
        tariff={tariff}
        variant={selected}
        params={params}
        catalogue={catalogue}
        loading={loading}
        error={error}
      />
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
                      profile={estimateProfile}
                      states={states}
                      scenario={scenario}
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
            <Link
              className="pc-compare"
              to={group === "smart-plugs" ? withPlugHours(comparisonLink, hours) : comparisonLink}
            >
              Compare {group === "smart-plugs" ? "smart plugs" : comparisons[group].label}
              {group === "smart-plugs"
                ? profile.subProfileCount > 0
                  ? " · base readings"
                  : ""
                : group === "network-devices"
                  ? ""
                  : group === "shelly"
                    ? " · switched off"
                    : " · standby only"}{" "}
              →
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
