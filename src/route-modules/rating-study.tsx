import { Link } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { ResearchArticle } from "../components/research/ResearchArticle";
import { studies } from "../config/research.mjs";
import { createPageMeta } from "../seo/meta";
import { annualKwh } from "../utils/energy";
import { compareRatings, medianPercent, peers, rows, sample } from "../utils/ratingStudy";

import chartStyles from "./bulb-study.css?inline";

const study = studies.ratings;
const counts = compareRatings(10);
const snapshot =
  "https://github.com/bramstroker/homeassistant-powercalc/blob/b5d2ae54b284172d90ec5ead9c573f4c28557ba3/profile_library/library.json";
const dataset = {
  powerColumns: { rated_w: "Rated power", max_w: "Recorded maximum power" },
  name: "Rated and recorded maximum power of smart bulbs, November 2026",
  description: `Rated watts, recorded maximum watts, supply voltage, fitting, rated light output and selection flags for ${rows.length} Powercalc bulb profiles.`,
  isBasedOn: snapshot,
  datePublished: "2026-12-30",
};

export const meta: MetaFunction = () => createPageMeta({ ...study, titleSuffix: "Powercalc" });

const examples = [
  ["signify", "LTA004", "Philips Hue White Ambiance"],
  ["nanoleaf", "NL67E200", "Nanoleaf Essentials"],
  ["ledvance", "AC41283", "LEDVANCE SMART+"],
  ["ikea", "LED1736G9", "IKEA TRÅDFRI"],
  ["lsc", "970714", "LSC RGB-CCT"],
].map(([brand, model, label]) => ({
  ...peers.find((row) => row.brand === brand && row.model === model)!,
  label,
}));

const RatingChart = () => {
  const [percent, setPercent] = useState(10);
  const { below, within, above } = compareRatings(percent);
  const groups = [
    { label: "Below range", style: "waiting", count: below },
    { label: "Within range", style: "lit", count: within },
    { label: "Above range", style: "balanced", count: above },
  ];
  return (
    <figure className="bulb-schedule">
      <figcaption>How close was the maximum to the rating?</figcaption>
      <label htmlFor="rating-band">
        Range around rated power
        <strong>±{percent}%</strong>
      </label>
      <input
        id="rating-band"
        type="range"
        min={5}
        max={20}
        step={5}
        value={percent}
        aria-valuetext={`Plus or minus ${percent} percent`}
        onChange={(event) => setPercent(event.target.valueAsNumber)}
      />
      <div className="bulb-schedule-track" aria-hidden="true">
        {groups.map(({ style, count }) => (
          <span
            key={style}
            className={style}
            style={{ width: (100 * count) / sample.length + "%" }}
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
        Each bulb has its own range. For a 9 W bulb, ±{percent}% includes readings from{" "}
        {((9 * (100 - percent)) / 100).toFixed(2)} W to {((9 * (100 + percent)) / 100).toFixed(2)}{" "}
        W.
      </small>
    </figure>
  );
};

const RatingStudy = () => (
  <ResearchArticle
    study={study}
    dataset={dataset}
    intro={
      <>
        For{" "}
        <strong>
          {counts.within} of {sample.length} smart bulbs
        </strong>
        , the highest power recorded in the profile was within 10% of the rated wattage. Even among
        bulbs rated at 9 W and 806 lumens, the recorded maximum ranged from{" "}
        <strong>6.90 W to 9.90 W</strong>.
      </>
    }
  >
    <style>{chartStyles}</style>
    <h2>Same 9 W rating, different readings</h2>
    <p>
      We found {peers.length} E27 bulbs rated at 9 W and 806 lumens that contributors tested at 230
      V. These five include the lowest and highest readings in that group. The annual figures assume
      three hours a day at each bulb’s recorded maximum.
    </p>
    <table aria-label="Recorded maximum and annual energy at that power for three hours a day">
      <thead>
        <tr>
          <th scope="col">9 W bulb</th>
          <th scope="col">Maximum</th>
          <th scope="col">kWh / year</th>
        </tr>
      </thead>
      <tbody>
        {examples.map((row) => (
          <tr key={row.path}>
            <th scope="row">
              <Link component={RouterLink} to={row.path}>
                {row.label}
              </Link>
              <small>{row.model}</small>
            </th>
            <td>{row.peak.toFixed(2)} W</td>
            <td>{annualKwh(row.peak, 3).toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p>
      Three hours a day at a constant 9 W would use {annualKwh(9, 3).toFixed(2)} kWh a year.
      Substituting each bulb’s recorded maximum puts the LSC and Philips Hue about 3.3 kWh a year
      apart. This example covers time with the light on. To include the rest of the day, see our{" "}
      <Link component={RouterLink} to={studies.bulbs.path}>
        smart bulb standby study
      </Link>
      .
    </p>
    <p>
      The profiles record electrical power. We have no simultaneous light readings to show whether
      these bulbs reached 806 lumens at their highest power setting. That makes it impossible to
      rank their efficiency from this table alone.
    </p>
    <h2>How many bulbs came within 10%?</h2>
    <p>
      Across the full sample, we divided each bulb’s maximum by its rated power. The median was{" "}
      {medianPercent.toFixed(1)}% of the rating. For {counts.above} bulbs the maximum was more than
      10% above the rating, while {counts.below} fell more than 10% below it. Narrow the range to 5%
      and {compareRatings(5).within} bulbs stay inside.
    </p>
    <RatingChart />
    <p>
      The range is a way to explore the data. A reading outside it tells us little about compliance
      with a manufacturer’s specification. Contributors used different meters and firmware, and the
      settings they tested varied. For a household energy estimate, check your bulb’s power graph at
      the brightness and colour you actually use.
    </p>
    <Link component={RouterLink} to="/compare/smart-bulbs">
      Compare smart bulbs in the live library →
    </Link>
    <h2>How we analysed the profiles</h2>
    <p>
      On 30 December 2026 we analysed the{" "}
      <Link href={snapshot}>Powercalc library as of 30 November 2026</Link>. Of {rows.length} bulb
      profiles, we excluded three linked profiles, one with multiple configurations, nine without a
      scripted measurement curve and named meter, two without a documented 120 V or 230 V supply and
      three missing a wattage. We dropped nine more profiles that shared a retail barcode with
      another eligible entry.
    </p>
    <p>
      We counted each remaining profile once, including 151 at 230 V and 49 at 120 V. We used the
      highest wattage in each profile’s lookup tables. A bulb may draw more at an untested setting.
      The library stores rated power separately, and its tools can check wattages extracted from
      product names against measured maxima. This can favour closer matches. We did not
      independently verify packaging or test a representative market sample.
    </p>
    <p id="data">
      <Link href={"/datasets/" + study.file} download={study.file}>
        Download all {rows.length} profiles (CSV)
      </Link>
      . The analysis column lists the first exclusion reason for each omitted profile. Links lead to
      live profiles, whose measurements may have changed since November.
    </p>
  </ResearchArticle>
);

export default RatingStudy;
