import CheckIcon from "@mui/icons-material/Check";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { useState } from "react";
import { Link } from "react-router";

import { DATASET_LICENSE_URL } from "../../seo/dataset";
import type { PowerProfile } from "../../types/PowerProfile";
import { authorPath } from "../../utils/urlSlugs.mjs";
import { GithubAvatar } from "../contributor/GithubAvatar";

export const ModelId = ({ id }: { id: string }) => {
  const [message, setMessage] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setMessage("Copied");
    } catch {
      setMessage("Copy failed");
    }
    setTimeout(() => setMessage(""), 2000);
  };
  return (
    <button
      type="button"
      className="pc-id"
      onClick={() => void copy()}
      aria-label={"Copy model ID " + id}
      title="Copy model ID"
    >
      <span aria-live="polite">{message || "Model ID"}</span>
      <b>{id}</b>
      {message === "Copied" ? <CheckIcon /> : <ContentCopyIcon />}
    </button>
  );
};

export const Contributors = ({ authors }: Pick<PowerProfile, "authors">) =>
  authors.length > 0 && (
    <section className="pc-authors" aria-label="Contributors">
      <h2>Contributors</h2>
      {authors.map(({ name, githubUsername }, i) =>
        githubUsername ? (
          <Link to={authorPath(githubUsername)} key={githubUsername}>
            <GithubAvatar
              username={githubUsername}
              name={name}
              aria-hidden="true"
              sx={{ width: 32, height: 32, fontSize: 14 }}
            />
            {name || githubUsername}
          </Link>
        ) : (
          <span key={i}>{name}</span>
        ),
      )}
    </section>
  );

const measurementLabels: Record<string, string> = {
  standby_power: "Standby power",
  standby_power_on: "Standby power when on",
  lut: "Lookup table",
  "multi_switch_config.power": "Relay power",
  "fixed_config.power": "Fixed power",
  "linear_config.power_curve": "Power curve",
};

export const MeasurementCredits = ({
  measurementSources,
}: Pick<PowerProfile, "measurementSources">) => {
  if (!measurementSources?.length) return null;
  return (
    <section className="pc-sources" aria-label="Measurement sources">
      <h2>Measurement sources</h2>
      {measurementSources.map(({ type, name, url, credit, fields, measured_on }, i) => (
        <p key={i}>
          <strong>
            {fields?.map((field) => measurementLabels[field] ?? field).join(", ") ??
              "All measurements"}
          </strong>
          <br />
          {type === "manufacturer_lab" ? "Lab measurements" : "Product specifications"} ·{" "}
          {url ? <a href={url}>{name}</a> : name}
          {measured_on && (
            <>
              {" "}
              · <time dateTime={measured_on}>{measured_on}</time>
            </>
          )}
          {credit && credit !== name && (
            <>
              <br />
              {credit}
            </>
          )}
        </p>
      ))}
      <p>
        <a href={DATASET_LICENSE_URL}>CC BY 4.0</a>
      </p>
    </section>
  );
};
