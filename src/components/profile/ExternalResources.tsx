import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import type { ResourceLink } from "../../utils/profileResources";

export const ExternalResources = ({ links }: { links: ResourceLink[] }) => {
  return (
    <section className="pc-resources" aria-labelledby="external-resources">
      <h2 id="external-resources">External resources</h2>
      {links.map(({ name, description, href }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={name + " · " + description}
          title={description}
        >
          <span>{name}</span>
          <OpenInNewIcon sx={{ fontSize: 16 }} />
        </a>
      ))}
    </section>
  );
};
