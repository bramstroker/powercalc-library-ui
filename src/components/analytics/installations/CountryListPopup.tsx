import CloseIcon from "@mui/icons-material/Close";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Box,
  IconButton,
  Typography,
  Avatar,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import * as React from "react";
import { ReactCountryFlag } from "react-country-flag";

import type { CountryStats } from "../../../api/analytics.api";
import { FLAG_URL } from "../../../config/site";
import { formatCountryName, numberFormat } from "../../../utils/formatters";
import { RankingTable } from "../../shared/RankingTable";

interface CountryListPopupProps {
  open: boolean;
  onClose: () => void;
  data: CountryStats[];
}

export const CountryListPopup = ({ open, onClose, data }: CountryListPopupProps) => {
  const sortedData = React.useMemo(
    () => [...data].sort((a, b) => b.percentage - a.percentage),
    [data],
  );

  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("md"));

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      fullScreen={fullScreen}
      aria-labelledby="country-list-dialog-title"
    >
      <DialogTitle
        id="country-list-dialog-title"
        sx={{ pr: 7, pl: { xs: 1.5, sm: 3 }, fontSize: { xs: "1.1rem", sm: "1.25rem" } }}
      >
        Installations by country ({data.length})
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{
            position: "absolute",
            right: 8,
            top: 8,
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: { xs: 1, sm: 2 } }}>
        <RankingTable
          title="Installations by country"
          nameLabel="Country"
          countLabel="Installations"
          shareLabel="Share of installations"
          rows={sortedData.map((country) => ({
            id: country.country_code,
            name: (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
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
                <Typography variant="body2">{formatCountryName(country.country_code)}</Typography>
              </Box>
            ),
            count: numberFormat.format(country.installation_count),
            share: `${country.percentage.toFixed(2)}%`,
          }))}
        />
      </DialogContent>
    </Dialog>
  );
};
