import { Link } from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { ResearchArticle } from "../components/research/ResearchArticle";
import { studies } from "../config/research.mjs";
import { createPageMeta } from "../seo/meta";
import { annualKwh } from "../utils/energy";
import { listeningSchedule, medianWatts, rows, sample, speakerUse } from "../utils/speakerStudy";

import chartStyles from "./speaker-study.css?inline";

const study = studies.speakers;
const twoHours = listeningSchedule(2);
const snapshot =
  "https://github.com/bramstroker/homeassistant-powercalc/tree/e19fdff6527d6d286edd32b44a6743d05dfad14f/profile_library";
const dataset = {
  powerColumns: {
    standby_w: "Standby power",
    playback_30_percent_w: "Playback power at 30% volume",
  },
  name: "Smart speaker standby and playback power, October 2026",
  description: `Standby and 30% volume playback power in watts for ${rows.length} Powercalc audio profiles with form factor, voltage, method, analysis flags and links to the original profiles.`,
  isBasedOn: snapshot,
  datePublished: "2026-12-30",
};

export const meta: MetaFunction = () => createPageMeta({ ...study, titleSuffix: "Powercalc" });

const examples = [
  ["apple", "A2374", "Apple HomePod mini"],
  ["amazon", "B7W64E", "Amazon Echo Dot (4th gen)"],
  ["apple", "A2825", "Apple HomePod (2nd gen)"],
  ["google", "H2C", "Google Nest Mini"],
  ["sonos", "one", "Sonos One"],
].map(([brand, model, label]) => ({
  ...sample.find((row) => row.brand === brand && row.model === model)!,
  label,
}));

const ListeningChart = () => {
  const [hours, setHours] = useState(2);
  const schedule = listeningSchedule(hours);
  const speakers = examples.map((speaker) => ({ ...speaker, ...speakerUse(speaker, hours) }));
  const scale = Math.max(...speakers.map((speaker) => speaker.total));

  return (
    <figure className="speaker-schedule">
      <figcaption>Where does a year’s electricity go?</figcaption>
      <label htmlFor="playback-hours">
        Daily playback at 30% volume <strong>{hours} h</strong>
      </label>
      <input
        id="playback-hours"
        type="range"
        min={0}
        max={12}
        value={hours}
        aria-valuetext={hours === 1 ? "1 hour" : hours + " hours"}
        onChange={(event) => setHours(event.target.valueAsNumber)}
      />
      <output htmlFor="playback-hours">
        With {24 - hours} hours in standby,{" "}
        <strong>
          {schedule.moreInStandby} of {sample.length}
        </strong>{" "}
        speakers use more energy waiting than playing. The median standby share is{" "}
        <strong>{schedule.standbyPercent}%</strong>.
      </output>
      <ul>
        {speakers.map(({ path, label, standby, playback, total }) => (
          <li key={path}>
            <div>
              <Link component={RouterLink} to={path}>
                {label}
              </Link>
              <strong>{total.toFixed(2)} kWh</strong>
            </div>
            <div className="speaker-track" aria-hidden="true">
              <span style={{ width: (100 * standby) / scale + "%" }} />
              <span style={{ width: (100 * playback) / scale + "%" }} />
            </div>
            <small>
              <span>Standby {standby.toFixed(2)} kWh</span>
              <span>Playback {playback.toFixed(2)} kWh</span>
            </small>
          </li>
        ))}
      </ul>
      <small>
        Five examples at 230 V. All bars start at zero and the longest shows the highest annual use
        among these five at your selected schedule. Totals use unrounded readings.
      </small>
    </figure>
  );
};

const SpeakerStudy = () => (
  <ResearchArticle
    study={study}
    dataset={dataset}
    intro={
      <>
        Across {sample.length} smart speakers, the median standby draw was{" "}
        <strong>{medianWatts} W</strong>. Leave a speaker at that power for 22 hours a day and it
        uses <strong>{annualKwh(medianWatts, 22).toFixed(2)} kWh a year</strong> before you count
        any music.
      </>
    }
  >
    <style>{chartStyles}</style>
    <h2>Two hours of music, 22 hours waiting</h2>
    <p>
      Imagine listening to the radio for an hour over breakfast and another hour while cooking
      dinner. We used each speaker’s power reading at 30% volume for those two hours and its standby
      reading for the rest of the day.
    </p>
    <p>
      All {sample.length} speakers used more energy in standby than during playback on that
      schedule. The median share spent in standby was <strong>{twoHours.standbyPercent}%</strong>.
      Move the slider to see how longer listening sessions change the balance.
    </p>
    <ListeningChart />
    <h2>Two speakers with similar annual use</h2>
    <p>
      The{" "}
      <Link component={RouterLink} to="/profiles/apple/a2825">
        second-generation HomePod
      </Link>{" "}
      drew 1.01 W in standby and 8.27 W at 30% volume. The{" "}
      <Link component={RouterLink} to="/profiles/google/h2c">
        Nest Mini
      </Link>{" "}
      drew 1.65 W in standby and 2.10 W during playback. With two hours of listening each day, their
      annual totals come out close at 14.15 and 14.78 kWh respectively.
    </p>
    <p>
      Extend listening to three hours and the HomePod spends more energy playing than waiting. The
      Nest Mini still uses most of its energy in standby. A 30% setting can produce very different
      sound levels on different speakers, so these examples illustrate how each speaker responds to
      a change in routine.
    </p>
    <p>
      For a speaker you rarely use, each extra watt in standby adds {annualKwh(1, 22).toFixed(2)}{" "}
      kWh a year at 22 idle hours a day. Multiply by your price per kWh, then add up the speakers in
      each room. Check the live comparisons for{" "}
      <Link component={RouterLink} to="/compare/echo-vs-nest">
        Echo and Nest models
      </Link>{" "}
      or{" "}
      <Link component={RouterLink} to="/compare/sonos-speakers">
        Sonos speakers
      </Link>
      .
    </p>
    <h2>How we analysed the profiles</h2>
    <p>
      On 30 December 2026 we analysed the{" "}
      <Link href={snapshot}>Powercalc archive from 31 October 2026</Link>. Of {rows.length} profiles
      in the smart speaker category, 23 lacked the standalone speaker designation, including
      displays, soundbars and subwoofers. Two more lacked a supply voltage. We counted each
      remaining profile once, with 26 at 230 V and five at 120 V.
    </p>
    <p>
      For each speaker we multiplied the watts in each state by the daily hours in that state,
      multiplied by 365 and divided by 1,000 to get annual kWh. We calculated the standby share for
      each speaker before taking the median. Standby means plugged in with playback stopped. The
      model assumes an immediate return to standby and excludes routers and other equipment.
    </p>
    <p>
      Contributors used different meters, audio tracks and settings. Firmware, network activity and
      delays before standby can change actual consumption. These scenarios describe the archived
      profiles and do not predict the average household’s listening habits.
    </p>
    <p id="data">
      <Link href={"/datasets/" + study.file} download={study.file}>
        Download all {rows.length} profiles (CSV)
      </Link>
      . The analysis column identifies excluded profiles. The links open current profiles, which may
      have changed since October.
    </p>
  </ResearchArticle>
);

export default SpeakerStudy;
