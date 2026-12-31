import { Typography } from "@mui/material";
import Avatar from "@mui/material/Avatar";
// Named, not default: this package's ESM entry is CJS interop, so a default import resolves to the
// module namespace object under Node and React rejects it as an invalid element type. That only
// bites during prerendering — the browser bundle interops the default import fine.
import { ReactCountryFlag } from "react-country-flag";

import type { CountryStats } from "../../../api/analytics.api";
import { FLAG_URL } from "../../../config/site";
import { formatCountryName } from "../../../utils/formatters";

import { InstallationDistribution } from "./InstallationDistribution";

interface Props {
  data: CountryStats[];
  limit: number;
}

export const TopCountriesList = ({ data, limit }: Props) => {
  const rows = [...data]
    .sort((a, b) => b.percentage - a.percentage)
    .map((country) => ({
      id: country.country_code,
      label: formatCountryName(country.country_code),
      count: country.installation_count,
      percentage: country.percentage,
      icon: (
        <Avatar
          sx={{
            width: 20,
            height: 20,
            bgcolor: "transparent",
          }}
        >
          <ReactCountryFlag
            cdnUrl={FLAG_URL}
            svg
            countryCode={country.country_code.toUpperCase()}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />
        </Avatar>
      ),
    }));

  return (
    <InstallationDistribution
      title="Installations by country"
      dialogColumn="Country"
      rows={rows}
      limit={limit}
      empty={<Typography color="text.secondary">No country data available.</Typography>}
    />
  );
};
