import { Link } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { STUDY_PATH } from "../config/comparisons.mjs";
import { SITE_URL } from "../config/site";
import download from "../data/smart-plugs-2026-12.csv?url";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { DATASET_LICENSE_URL, POWERCALC_PUBLISHER } from "../seo/dataset";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";
import { annualKwh } from "../utils/energy";
import { medianOff, medianOn, networkSample, sample, scheduledUse } from "../utils/plugStudy";

import styles from "./plug-study.css?inline";

const title = "How much electricity does a smart plug use?";
const description =
  "Across 57 smart plugs, median power was 0.378 W off and 0.91 W on. Compare Zigbee and Wi-Fi, see when a timer saves energy and download the readings.";
const breadcrumbs = [
  { label: "Home", to: "/" },
  { label: "Compare", to: "/compare" },
  { label: "Smart plug study" },
];
const url = SITE_URL + STUDY_PATH;
const dataset = {
  "@type": "Dataset",
  "@id": url + "#data",
  name: "Smart plug self-consumption, December 2026",
  description:
    "Switch-off and switch-on readings for 63 Powercalc profiles with inclusion flags, voltage, connectivity and source links.",
  creator: POWERCALC_PUBLISHER,
  license: DATASET_LICENSE_URL,
  url,
  distribution: {
    "@type": "DataDownload",
    encodingFormat: "text/csv",
    contentUrl: new URL(download, SITE_URL).href,
  },
};

export const meta: MetaFunction = () =>
  createPageMeta({ path: STUDY_PATH, title, titleSuffix: "Powercalc", description });

const zigbee = networkSample("zigbee");
const wifi = networkSample("wifi");

const examples = [
  ["nous", "A1Z", "NOUS A1Z"],
  ["ikea", "E2491", "IKEA GRILLPLATS"],
  ["innr", "SP 240", "Innr SP 240"],
  ["ikea", "E2206", "IKEA INSPELNING"],
  ["tp-link", "HS110", "TP-Link HS110"],
].map(([brand, id, label]) => ({
  ...sample.find((row) => row.brand === brand && row.model === id)!,
  label,
}));
const scale = Math.max(...examples.flatMap((p) => [p.off, p.on]));

const PlugChart = () => (
  <figure>
    <figcaption>Power drawn by the plug itself</figcaption>
    {examples.map((plug) => (
      <div className="study-pair" key={plug.path}>
        <Link component={RouterLink} to={plug.path}>
          {plug.label}
        </Link>
        {(["off", "on"] as const).map((state) => (
          <div className="study-bar" key={state}>
            <span>{state === "off" ? "Off" : "On"}</span>
            <div aria-hidden="true">
              <div style={{ width: (100 * plug[state]) / scale + "%" }} />
            </div>
            <strong>{plug[state].toFixed(2)} W</strong>
          </div>
        ))}
      </div>
    ))}
    <small>
      Five examples at 230 V. All bars start at zero and use the same scale. Select a model for the
      measurement notes.
    </small>
  </figure>
);

const PlugStudy = () => {
  return (
    <div className="plug-study-page">
      <style>{styles}</style>
      <StructuredData
        graph={[
          breadcrumbStructuredData(breadcrumbs),
          {
            "@type": "Article",
            headline: title,
            description,
            author: POWERCALC_PUBLISHER,
            mainEntityOfPage: url,
            about: { "@id": dataset["@id"] },
          },
          dataset,
        ]}
      />
      <PageBreadcrumbs items={breadcrumbs} includeStructuredData={false} />
      <article className="plug-study">
        <header>
          <div className="study-kicker">Powercalc research · 27 December 2026</div>
          <h1>{title}</h1>
          <p>
            A smart plug still needs power when you switch its outlet off. Across {sample.length}{" "}
            models, the median was <strong>{medianOff} W off</strong> and{" "}
            <strong>{medianOn} W on</strong>. Leave the outlet on all year and the plug alone uses a
            median of <strong>{scheduledUse(24).toFixed(2)} kWh</strong>.
          </p>
          <Link href={download} download="smart-plugs-2026-12.csv">
            Download the data (CSV) ↓
          </Link>
        </header>
        <section>
          <h2>Why the switch position matters</h2>
          <p>
            Imagine powering a desk setup for eight hours a day. An IKEA INSPELNING draws 0.80 W for
            those eight hours and 0.23 W for the other sixteen. That adds up to{" "}
            <strong>3.68 kWh a year</strong> before counting the computer or monitor.
          </p>
          <p>
            On the same schedule, an IKEA GRILLPLATS uses 2.66 kWh. The two plugs draw almost the
            same power when off. Most of the difference comes from the hours the outlet is on.
          </p>
          <PlugChart />
          <p>
            Across all 57 plugs, {sample.filter((p) => p.on < 1).length} drew less than 1 W with the
            outlet on. The lowest reading was {Math.min(...sample.map((p) => p.on))} W and the
            highest was {Math.max(...sample.map((p) => p.on))} W. That gap is 15.77 kWh a year for
            one always-on outlet. If you have several plugs, start by measuring the ones that stay
            on around the clock.
          </p>
          <h2>When does a timer actually save energy?</h2>
          <p>
            Consider a monitor that would otherwise spend those sixteen hours in standby. At 0.5 W
            it would use 2.92 kWh a year during those hours. Switching it off with the INSPELNING
            would cost an extra 0.76 kWh. At 3 W, the same schedule saves 13.84 kWh after accounting
            for the plug.
          </p>
          <p>
            Measure everything on the power strip together. Count only the hours when the plug would
            cut power, and include the plug’s own consumption for the full day. The calculation
            assumes the appliance uses the same energy during active hours in both cases.
          </p>
          <h2>Do Zigbee plugs use less than Wi-Fi plugs?</h2>
          <p>
            In the 230 V sample, the Zigbee group drew less at the median in both states. With the
            outlet off, the gap was {(wifi.off - zigbee.off).toFixed(2)} W. Over a full year in that
            state, that works out to {annualKwh(wifi.off - zigbee.off).toFixed(2)} kWh per plug.
          </p>
          <table aria-label="Median plug power at 230 V">
            <thead>
              <tr>
                <th>Connection</th>
                <th>Models</th>
                <th>Off</th>
                <th>On</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["Zigbee", zigbee],
                  ["Wi-Fi", wifi],
                ] as const
              ).map(([label, group]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{group.count}</td>
                  <td>{group.off.toFixed(2)} W</td>
                  <td>{group.on.toFixed(2)} W</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Power ranges overlap. The Wi-Fi NOUS A1T draws 0.54 W when on, below the Zigbee median
            of 0.80 W. The groups contain different hardware, indicators and metering circuits.
            These measurements cannot isolate the effect of the radio. A dedicated hub would add its
            own consumption.
          </p>
          <Link component={RouterLink} to="/compare/zigbee-vs-wifi">
            Compare Zigbee and Wi-Fi models →
          </Link>
          <h2>How we analysed the profiles</h2>
          <p>
            We took a snapshot of the{" "}
            <Link component={RouterLink} to="/">
              Powercalc library
            </Link>{" "}
            on 27 December 2026. We found 63 smart switch profiles with a plug form factor, a
            documented mains supply of at least 100 V and readings for both switch positions.
          </p>
          <p>
            We removed three Tasmota entries that repeat existing hardware and three profiles whose
            notes describe copied readings (Innr SP 120 and Philips Hue LOM001 and LOM007). We gave
            each of the 57 remaining profiles equal weight regardless of installation count. The
            radio comparison uses only entries recorded at 230 V.
          </p>
          <p>
            For each model we multiply watts in each state by daily hours in that state, add the
            results and multiply by 365 ÷ 1,000. We then take the middle annual value. The off and
            on medians can come from different plugs.
          </p>
          <p>
            Contributors used different meters, firmware and test conditions. Sub-watt measurements
            are sensitive to meter resolution. The sample reflects devices submitted by the
            community and does not represent market share. The{" "}
            <Link component={RouterLink} to="/compare/smart-plugs">
              live comparison
            </Link>{" "}
            includes all eligible profiles and may change as contributors add measurements.
          </p>
          <p id="data">
            <Link href={download} download="smart-plugs-2026-12.csv">
              Download all 63 profiles (CSV)
            </Link>
            . The analysis column identifies included, duplicate and copied entries. Each row links
            to the source profile.
          </p>
        </section>
      </article>
    </div>
  );
};

export default PlugStudy;
