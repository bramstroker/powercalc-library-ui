import { Button, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { DirectoryHeader } from "../components/shared/directory/DirectoryHeader";

export const NotFound = ({ model }: { model?: string }) => {
  return (
    <>
      <Typography variant="overline">404 Not Found</Typography>
      <DirectoryHeader
        title="Page not found"
        summary={
          model
            ? "This profile link may be outdated. Search for the model across all manufacturers or edit the search above."
            : "This link may be outdated. Search by brand, model number or barcode to find your device."
        }
      />
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          "& .MuiButton-root": { overflowWrap: "anywhere", minHeight: 40 },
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
