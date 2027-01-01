import { Box, Link, Paper, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link as RouterLink } from "react-router";

import { browseLibraryQuery } from "../../queries/library.query";
import { findReportedModel, type ReportedModel } from "../../utils/reportedModels";
import { ResourceLink } from "../shared/ResourceLink";

const repository = "https://github.com/bramstroker/homeassistant-powercalc";

export const ReportedModelCard = ({ manufacturer, model }: ReportedModel) => {
  const library = useQuery({ ...browseLibraryQuery(), retry: false });
  const candidates = library.data ? findReportedModel(library.data, { manufacturer, model }) : [];
  const device = manufacturer + " " + model;
  const title =
    candidates.length === 1 && !candidates[0].exact
      ? `Possible alias for ${candidates[0].label}: ${device}`
      : "Missing model alias: " + device;
  const aliasUrl =
    repository + "/issues/new?" + new URLSearchParams({ template: "bug.yml", title });
  return (
    <Paper
      component="section"
      aria-labelledby="reported-model"
      variant="outlined"
      sx={{ p: { xs: 2, md: 2.5 }, mb: 2, borderRadius: 2, overflowWrap: "anywhere" }}
    >
      <Typography variant="overline" color="text.secondary">
        Device to check
      </Typography>
      <Typography id="reported-model" component="h2" variant="h6" sx={{ fontWeight: 700 }}>
        {device}
      </Typography>
      {library.isPending ? (
        <div role="status">Checking model IDs and aliases…</div>
      ) : library.isError ? (
        <div role="alert">Could not check the catalogue. Search the library before measuring.</div>
      ) : candidates.length ? (
        <Box sx={{ mt: 1 }}>
          <Typography variant="body2">
            Check the exact hardware and variant before reusing a profile.
          </Typography>
          <Box component="ul" sx={{ pl: 2.5, my: 1 }}>
            {candidates.map((candidate) => (
              <li key={candidate.path}>
                <Link component={RouterLink} to={candidate.path}>
                  {candidate.label}
                </Link>
                {candidate.name && " · " + candidate.name} ·{" "}
                {candidate.exact ? "Listed ID or alias" : "Possible alias"}
              </li>
            ))}
          </Box>
        </Box>
      ) : (
        <Typography variant="body2">
          No matching identifier found for this manufacturer. Check the packaging for other model
          names or a barcode.
        </Typography>
      )}

      <ResourceLink to={"/?" + new URLSearchParams({ q: model })}>Search all brands</ResourceLink>

      <Box
        sx={{
          mt: 1.5,
          pt: 1.5,
          borderTop: 1,
          borderColor: "divider",
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
        }}
      >
        <Box>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
            Same device, different ID?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Include the existing profile URL and explain how you verified that the hardware is
            identical.
          </Typography>
          <ResourceLink href={aliasUrl}>Suggest an alias on GitHub</ResourceLink>
        </Box>
        <Box>
          <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 700 }}>
            Different hardware?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Follow the measurement steps below. Share your readings with the manufacturer, model ID
            and meter used.
          </Typography>
          <ResourceLink href={repository + "/discussions/categories/finished-measurements"}>
            Share measurements on GitHub
          </ResourceLink>
        </Box>
      </Box>
    </Paper>
  );
};
