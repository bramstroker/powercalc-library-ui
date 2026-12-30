import { Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

export const NotFound = ({ model }: { model?: string }) => {
  return (
    <>
      <Typography variant="overline">404 Not Found</Typography>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 800 }}>
        Page not found
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        {model
          ? "This profile link may be outdated. Search for the model across all manufacturers or edit the search above."
          : "This link may be outdated. Search by brand, model number or barcode to find your device."}
      </Typography>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          mt: 2,
          "& .MuiButton-root": { textTransform: "none", overflowWrap: "anywhere", minHeight: 40 },
        }}
      >
        <Button
          component={RouterLink}
          to={model ? `/?${new URLSearchParams({ q: model })}` : "/"}
          variant="contained"
        >
          {model ? `Search for “${model}”` : "Browse profiles"}
        </Button>
        <Button component={RouterLink} to="/manufacturers">
          Manufacturers
        </Button>
        <Button component={RouterLink} to="/contribute">
          Contribute a profile
        </Button>
      </Stack>
    </>
  );
};
