import { Box, Link, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { studies } from "../../../config/research.mjs";

export const LibraryIntroduction = () => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
      alignItems: "start",
      gap: { xs: 1.5, md: 3 },
      px: 2,
      py: 1.5,
      borderBottom: 1,
      borderColor: "divider",
    }}
  >
    <Box>
      <Typography component="h1" variant="subtitle1" sx={{ fontWeight: 700 }}>
        Find a power profile
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Use a device power profile to estimate energy use in Home Assistant. Search by brand, model,
        product name or barcode.
      </Typography>
      <Box component="details" sx={{ mt: 0.5 }}>
        <Typography
          component="summary"
          variant="body2"
          sx={{ cursor: "pointer", color: "primary.main", width: "fit-content" }}
        >
          Where can I find the model number?
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 800 }}>
          Check the label on your device or its packaging. You can also find the model in Home
          Assistant under Settings → Devices &amp; services → Devices, then open your device. Search
          the model number exactly as shown, or try the barcode on the packaging. Check that the
          profile matches your exact model and variant before using it.
        </Typography>
      </Box>
    </Box>
    <Box
      component="nav"
      aria-label="Powercalc research"
      sx={{
        borderLeft: { md: 1 },
        borderColor: { md: "divider" },
        pl: { md: 3 },
      }}
    >
      <Link
        component={RouterLink}
        to="/research"
        variant="subtitle1"
        underline="hover"
        sx={{ fontWeight: 700 }}
      >
        Powercalc research →
      </Link>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, auto)", md: "auto auto" },
          justifyContent: "start",
          columnGap: { xs: 1.5, sm: 3 },
        }}
      >
        {Object.values(studies).map(({ path, topic }) => (
          <Link
            key={path}
            component={RouterLink}
            to={path}
            variant="body2"
            underline="hover"
            sx={{ lineHeight: 1.8, width: "fit-content" }}
          >
            {topic}
          </Link>
        ))}
      </Box>
    </Box>
  </Box>
);
