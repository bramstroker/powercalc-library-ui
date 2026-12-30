import { Typography, LinearProgress, Stack, Card, CardContent, Button } from "@mui/material";
import Avatar from "@mui/material/Avatar";
import * as React from "react";
// Named, not default: this package's ESM entry is CJS interop, so a default import resolves to the
// module namespace object under Node and React rejects it as an invalid element type. That only
// bites during prerendering — the browser bundle interops the default import fine.
import { ReactCountryFlag } from "react-country-flag";

import type { CountryStats } from "../../../api/analytics.api";
import { FLAG_URL } from "../../../config/site";
import { formatCountryName } from "../../../utils/formatters";

import { CountryListPopup } from "./CountryListPopup";

interface Props {
  data: CountryStats[];
  limit: number;
}

export const TopCountriesList = ({ data, limit }: Props) => {
  const [isPopupOpen, setIsPopupOpen] = React.useState(false);

  const topX = React.useMemo(
    () => [...data].sort((a, b) => b.percentage - a.percentage).slice(0, limit),
    [data, limit],
  );

  const remainingPercentage = React.useMemo(() => {
    const topXTotal = topX.reduce((sum, country) => sum + country.percentage, 0);
    return Math.max(0, 100 - topXTotal);
  }, [topX]);

  const handleOpenPopup = () => {
    setIsPopupOpen(true);
  };

  const handleClosePopup = () => {
    setIsPopupOpen(false);
  };

  return (
    <>
      <Card variant="outlined" sx={{ borderRadius: 2, height: "100%" }}>
        <CardContent sx={{ "&:last-child": { pb: 1 } }}>
          <Stack
            direction="row"
            sx={{ justifyContent: "space-between", alignItems: "center", gap: 1, mb: 1 }}
          >
            <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
              Installations by country
            </Typography>
            {data.length > 0 && (
              <Button
                variant="text"
                size="small"
                onClick={handleOpenPopup}
                sx={{ textTransform: "none", flexShrink: 0 }}
              >
                View all
              </Button>
            )}
          </Stack>
          {!data.length && (
            <Typography color="text.secondary">No country data available.</Typography>
          )}
          {topX.map((country) => (
            <Stack
              key={country.country_code}
              direction="row"
              sx={{ alignItems: "center", gap: 1.5, pb: 1.25 }}
            >
              <Avatar
                sx={{
                  width: 24,
                  height: 24,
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
              <Stack sx={{ gap: 0.5, flexGrow: 1 }}>
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: "500" }}>
                    {formatCountryName(country.country_code)}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {country.percentage.toFixed(2)}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  aria-label={`${formatCountryName(country.country_code)} share of installations`}
                  value={country.percentage}
                />
              </Stack>
            </Stack>
          ))}

          {/* Other entry for remaining percentage */}
          {data.length > 0 && remainingPercentage >= 0.005 && (
            <Stack direction="row" sx={{ alignItems: "center", gap: 1.5, pb: 1.25 }}>
              <div style={{ width: 24, height: 24 }} />
              <Stack sx={{ gap: 0.5, flexGrow: 1 }}>
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: "500" }}>
                    Other
                  </Typography>
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    {remainingPercentage.toFixed(2)}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  aria-label="Share of installations in other countries"
                  value={remainingPercentage}
                />
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      <CountryListPopup open={isPopupOpen} onClose={handleClosePopup} data={data} />
    </>
  );
};
