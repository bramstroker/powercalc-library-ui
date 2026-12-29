import { Link } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { BULB_STUDY_PATH } from "../config/comparisons.mjs";
import { SITE_URL } from "../config/site";
import download from "../data/smart-bulbs-2026-12.csv?url";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { DATASET_LICENSE_URL, POWERCALC_PUBLISHER } from "../seo/dataset";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";
import { compareDailyUse, medianWatts, peers, rows, sample } from "../utils/bulbStudy";
import { annualKwh } from "../utils/energy";

import chartStyles from "./bulb-study.css?inline";
import styles from "./plug-study.css?inline";

const title = "How much electricity do smart bulbs use when turned off?";
const description = `Across ${sample.length} smart bulbs, median standby power was ${medianWatts} W. See when a bulb uses more energy waiting than lighting a room and download the measurements.`;
const breadcrumbs = [
  { label: "Home", to: "/" },
  { label: "Compare", to: "/compare" },
  { label: "Smart bulb study" },
];
const url = SITE_URL + BULB_STUDY_PATH;
const published = "2026-12-29";
const dataset = {
  "@type": "Dataset",
  "@id": url + "#data",
  name: "Smart bulb standby power, December 2026",
  description: `Standby and maximum power for ${rows.length} Powercalc bulb profiles with voltage, fitting, light output, analysis flags and links to the original profiles.`,
  datePublished: published,
  creator: POWERCALC_PUBLISHER,
  license: DATASET_LICENSE_URL,
  isAccessibleForFree: true,
  url,
  distribution: {
    "@type": "DataDownload",
    encodingFormat: "text/csv",
    contentUrl: new URL(download, SITE_URL).href,
  },
};

export const meta: MetaFunction = () =>
  createPageMeta({ path: BULB_STUDY_PATH, title, titleSuffix: "Powercalc", description });

const oneHour = compareDailyUse(60);
const examples = [
  ["ikea", "LED2103G5", "IKEA TRÅDFRI"],
  ["nanoleaf", "NL67E200", "Nanoleaf Essentials"],
  ["signify", "LTA004", "Philips Hue White Ambiance"],
  ["tp-link", "L530", "TP-Link Tapo"],
  ["lsc", "970714", "LSC RGB-CCT"],
].map(([brand, model, label]) => ({
  ...peers.find((p) => p.brand === brand && p.model === model)!,
  label,
}));

const ScheduleChart = () => {
  const [minutes, setMinutes] = useState(60);
  const counts = compareDailyUse(minutes);
  const groups = [
    { label: "More in standby", style: "waiting", count: counts.standby },
    { label: "Equal", style: "balanced", count: counts.equal },
    { label: "More while lit", style: "lit", count: counts.lit },
  ];
  return (
    <figure className="bulb-schedule">
      <figcaption>Which part of the day uses more energy?</figcaption>
      <label htmlFor="minutes-lit">
        Minutes lit per day
        <strong>{minutes} min</strong>
      </label>
      <input
        id="minutes-lit"
        type="range"
        min={15}
        max={240}
        step={15}
        value={minutes}
        aria-label="Minutes lit per day"
        aria-valuetext={minutes + " minutes"}
        onChange={(event) => setMinutes(event.target.valueAsNumber)}
      />
      <div className="bulb-schedule-track" aria-hidden="true">
        {groups.map(({ style, count }) => (
          <span
            key={style}
            className={style}
            style={{ width: (100 * count) / counts.total + "%" }}
          />
        ))}
      </div>
      <ul aria-live="polite" aria-atomic="true">
        {groups.map(({ style, count, label }) => (
          <li key={style}>
            <span className={style}>{label}</span>
            <strong>{count}</strong>
          </li>
        ))}
      </ul>
      <small>
        Each of the {counts.total} bulbs runs at its own maximum power for the selected time and
        spends the rest of the day in standby. Dimming can shift more bulbs into the first group.
      </small>
    </figure>
  );
};

const BulbStudy = () => (
  <div className="plug-study-page">
    <style>{styles + chartStyles}</style>
    <StructuredData
      graph={[
        breadcrumbStructuredData(breadcrumbs),
        {
          "@type": "Article",
          headline: title,
          description,
          datePublished: published,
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
        <div className="study-kicker">Powercalc research · 29 December 2026</div>
        <h1>{title}</h1>
        <p>
          When you turn a smart bulb off in an app, it still draws power to receive the next
          command. Across {sample.length} bulbs, the median was{" "}
          <strong>{medianWatts} W in standby</strong>. At that rate, a bulb that spends 20 hours a
          day off uses <strong>{annualKwh(medianWatts, 20).toFixed(2)} kWh a year</strong> just
          waiting.
        </p>
        <Link href={download} download="smart-bulbs-2026-12.csv">
          Download the data (CSV) ↓
        </Link>
      </header>
      <section>
        <h2>One hour of light, 23 hours on standby</h2>
        <p>
          Take a hallway lit by a{" "}
          <Link component={RouterLink} to="/profiles/signify/lta004">
            Philips Hue White Ambiance LTA004
          </Link>
          . One hour at its maximum of 6.9 W uses 6.9 Wh. During the other 23 hours, the bulb draws
          0.30 W in standby. That adds up to another 6.9 Wh, exactly half its daily energy use.
        </p>
        <p>
          We tried that schedule on all {oneHour.total} bulbs with both readings.
          <strong> {oneHour.standby} used more energy in standby than while lit.</strong> Two tied
          and {oneHour.lit} used more while lit. Cut the lighting time to 30 minutes a day and the
          standby count rises to {compareDailyUse(30).standby}.
        </p>
        <ScheduleChart />
        <p>
          If you have ten bulbs at the median standby draw and use them for four hours a day, their
          combined standby use comes to {annualKwh(10 * medianWatts, 20).toFixed(2)} kWh per year.
          Multiply that by your electricity price per kWh to get the annual cost. This assumes the
          wall switches stay on. Cutting power to a bulb also stops it responding to commands.
        </p>
        <h2>Same fitting and brightness, different standby power</h2>
        <p>
          We found {peers.length} profiles measured at 230 V with E27 as the only listed fitting and
          a rated output of 806 lumens. Standby power ranged from 0.11 W to 0.90 W. At 20 hours a
          day in standby, the gap is 5.77 kWh a year per bulb.
        </p>
        <table aria-label="Standby use of five 806 lumen E27 bulbs at 230 V">
          <thead>
            <tr>
              <th scope="col">Bulb</th>
              <th scope="col">Standby</th>
              <th scope="col">kWh / year</th>
            </tr>
          </thead>
          <tbody>
            {examples.map((p) => (
              <tr key={p.path}>
                <th scope="row">
                  <Link component={RouterLink} to={p.path}>
                    {p.label}
                  </Link>
                  <small>{p.model}</small>
                </th>
                <td>{p.standby.toFixed(2)} W</td>
                <td>{annualKwh(p.standby, 20).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          These five examples differ in colour options, connectivity and power while lit. A lower
          standby reading alone cannot tell you which will use less electricity overall. For a
          rarely used hallway, compare standby first. For a desk lit all day, check the power graph
          at your usual brightness too.
        </p>
        <Link component={RouterLink} to="/compare/smart-bulbs">
          Compare smart bulbs by fitting and power →
        </Link>
        <h2>How we analysed the profiles</h2>
        <p>
          On 29 December 2026 the{" "}
          <Link component={RouterLink} to="/">
            Powercalc library
          </Link>{" "}
          listed {rows.length} lights with the bulb form factor. In order, we excluded 18 estimated
          standby values, two more profiles linked to other measurements, two without a documented
          120 V or 230 V supply and three with multiple configurations. Three pairs of the remaining
          profiles shared retail barcodes. We excluded all six to avoid counting the same product
          twice.
        </p>
        <p>
          We counted each remaining profile once, regardless of popularity. The sample includes 154
          profiles at 230 V and 46 at 120 V. One lacked a maximum reading and contributed only to
          the standby analysis. We multiplied each power reading by the hours spent in that state to
          get Wh, then multiplied by 365 and divided by 1,000 for annual kWh. The schedules are
          examples. They exclude hubs and bridges.
        </p>
        <p>
          Contributors used different meters, firmware and test conditions. Sub-watt readings can be
          sensitive to meter resolution. Brands and generations appear in different proportions, and
          different model codes can still share hardware. The results describe this snapshot of
          community measurements. Our{" "}
          <Link component={RouterLink} to="/compare/wifi-vs-zigbee-bulbs">
            live Wi-Fi and Zigbee comparison
          </Link>{" "}
          uses a narrower 230 V sample and updates as new profiles arrive.
        </p>
        <p id="data">
          <Link href={download} download="smart-bulbs-2026-12.csv">
            Download all {rows.length} profiles (CSV)
          </Link>
          . The analysis column gives the first exclusion reason or marks a profile as included.
          Each row links to the source profile.
        </p>
      </section>
    </article>
  </div>
);

export default BulbStudy;
