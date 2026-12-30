import LaunchIcon from "@mui/icons-material/Launch";
import { Box, Button, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { ApiExamples } from "../components/content/ApiExamples";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { API_BASE_URL, API_ENDPOINTS } from "../config/api";
import { SITE_URL } from "../config/site";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { DATASET_LICENSE_URL, POWERCALC_PUBLISHER } from "../seo/dataset";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";

const title = "Powercalc API";
const description =
  "Find devices by model, brand or barcode and read their power consumption in watts. The public API returns JSON and requires no API key.";
const breadcrumbs = [{ label: "Home", to: "/" }, { label: "Developers" }];
const docs = API_BASE_URL + "/docs";
const spec = API_BASE_URL + "/openapi.json";

export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/developers",
    title: "Powercalc API for developers",
    titleSuffix: "",
    description,
  });

const resources = [
  ["Full library (JSON)", API_ENDPOINTS.LIBRARY],
  ["Library changes", API_ENDPOINTS.LIBRARY_CHANGES],
  ["API root", API_BASE_URL + "/"],
  ["API catalog", API_BASE_URL + "/.well-known/api-catalog"],
  ["llms.txt", "/llms.txt"],
];

const Developers = () => (
  <>
    <StructuredData
      graph={[
        breadcrumbStructuredData(breadcrumbs),
        {
          "@type": "WebAPI",
          "@id": API_BASE_URL + "/#api",
          name: title,
          description,
          url: API_BASE_URL + "/",
          provider: POWERCALC_PUBLISHER,
          documentation: [SITE_URL + "/developers", docs, spec],
          mainEntityOfPage: SITE_URL + "/developers",
          serviceType: "Device power profiles and aggregate usage statistics",
        },
      ]}
    />
    <PageBreadcrumbs items={breadcrumbs} includeStructuredData={false} />
    <Stack
      direction={{ xs: "column", md: "row" }}
      sx={{ alignItems: { md: "center" }, justifyContent: "space-between", gap: 2, mb: 4 }}
    >
      <Box>
        <Typography
          component="h1"
          variant="h3"
          sx={{ fontWeight: 800, fontSize: { xs: "2rem", sm: "2.6rem" } }}
        >
          {title}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: "64ch" }}>
          {description}
        </Typography>
      </Box>
      <Stack
        direction="row"
        sx={{
          gap: { xs: 1, sm: 1.5 },
          flexShrink: 0,
          flexWrap: "wrap",
          "& a": { textTransform: "none", px: { xs: 1.25, sm: 2 } },
        }}
      >
        <Button href={docs} variant="contained" endIcon={<LaunchIcon />}>
          API reference
        </Button>
        <Button href={spec} variant="outlined">
          OpenAPI JSON
        </Button>
      </Stack>
    </Stack>

    <ApiExamples />

    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" },
        gap: { xs: 3, md: 7 },
        mt: 4,
      }}
    >
      <Stack component="section" sx={{ gap: 1.5, minWidth: 0, overflowWrap: "anywhere" }}>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
          From search to a device profile
        </Typography>
        <Typography>
          Search <Link href={API_BASE_URL + "/devices/search?q=LTA004"}>/devices/search</Link> with{" "}
          <code>q</code> for a model, alias or GTIN. Filter by <code>manufacturer</code> or{" "}
          <code>device_type</code>. For the next page, pass <code>next_offset</code> as{" "}
          <code>offset</code> until it is <code>null</code>.
        </Typography>
        <Typography>
          Follow an item’s <code>api_url</code> to keep the exact case of the model ID. For example,
          the{" "}
          <Link component={RouterLink} to="/profiles/signify/lta004">
            Philips Hue LTA004
          </Link>{" "}
          has three different power values.
        </Typography>
        <Box
          component="dl"
          sx={{
            m: 0,
            "& > div": {
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 0.5,
              py: 1,
              flexDirection: { xs: "column", sm: "row" },
              borderBottom: 1,
              borderColor: "divider",
            },
            "& dd": { m: 0, color: "text.secondary" },
          }}
        >
          <div>
            <dt>
              <code>standby_power_w</code>
            </dt>
            <dd>0.3 W in standby</dd>
          </div>
          <div>
            <dt>
              <code>max_power_w</code>
            </dt>
            <dd>6.9 W measured peak</dd>
          </div>
          <div>
            <dt>
              <code>rated_power_w</code>
            </dt>
            <dd>9 W manufacturer rating</dd>
          </div>
        </Box>
        <Typography>
          A value of <code>null</code> means no numeric reading is available. Preserve{" "}
          <code>0</code> as zero watts. When <code>standby_power_estimated</code> is true, label the
          value as an estimate.
        </Typography>
        <Typography>
          Cite <code>profile_url</code> when sharing a reading. Use <code>raw_profile_url</code> for
          the original settings and <code>files_url</code> for the list of source files. Read about{" "}
          <Link component={RouterLink} to="/measurement-quality">
            measurement quality
          </Link>{" "}
          and check the <Link href={DATASET_LICENSE_URL}>MIT license</Link> before redistributing
          data.
        </Typography>
      </Stack>
      <Box component="section">
        <Typography component="h2" variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          Data and resources
        </Typography>
        <Stack sx={{ alignItems: "flex-start", "& a": { py: 0.9 } }}>
          <Link component={RouterLink} to="/research">
            Research and CSV datasets
          </Link>
          <Link component={RouterLink} to="/style-guide">
            Library style guide
          </Link>
          {resources.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}
            >
              {label} <LaunchIcon sx={{ fontSize: 16 }} />
            </Link>
          ))}
        </Stack>
      </Box>
    </Box>
  </>
);

export default Developers;
