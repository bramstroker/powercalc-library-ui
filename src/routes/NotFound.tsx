import { Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

export const NotFound = () => {
  return (
    <>
      <Typography variant="overline">404 Not Found</Typography>
      <Typography variant="h5" component="h1">
        Page not found
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        This link may be outdated. Search by brand, model number or barcode to find your device.
      </Typography>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
        <Button component={RouterLink} to="/" variant="contained">
          Browse profiles
        </Button>
        <Button component={RouterLink} to="/manufacturers">
          Manufacturers
        </Button>
        <Button component={RouterLink} to="/contribute">
          Request a device
        </Button>
      </Stack>
    </>
  );
};
