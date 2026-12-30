import CheckIcon from "@mui/icons-material/Check";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { useState } from "react";
import { Link } from "react-router";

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
