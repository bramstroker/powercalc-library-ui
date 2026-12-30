import LaunchIcon from "@mui/icons-material/Launch";
import SourceOutlinedIcon from "@mui/icons-material/SourceOutlined";
import { Box, Button, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { ApiExamples } from "../components/content/ApiExamples";
import { DirectoryHeader } from "../components/shared/directory/DirectoryHeader";
import { InformationCard } from "../components/shared/InformationCard";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { ResourceLink } from "../components/shared/ResourceLink";
import { API_BASE_URL, API_ENDPOINTS } from "../config/api";
import { SITE_URL } from "../config/site";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import {
  DATASET_LICENSE_URL,
  DATASET_TERMS_PATH,
  POWERCALC_PROJECT_URL,
  POWERCALC_PUBLISHER,
} from "../seo/dataset";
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
    <DirectoryHeader
      title={title}
      summary={description}
      actions={
        <>
          <Button
            href={docs}
            variant="contained"
            endIcon={<LaunchIcon />}
            sx={{ px: { xs: 1.25, sm: 2 } }}
          >
            API reference
          </Button>
          <Button href={spec} variant="outlined" sx={{ px: { xs: 1.25, sm: 2 } }}>
            OpenAPI JSON
          </Button>
        </>
      }
    />

    <ApiExamples />

    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" },
        gap: { xs: 3, md: 4 },
        alignItems: "start",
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
          Use <code>raw_profile_url</code> for the original settings and <code>files_url</code> for
          the list of source files. Read about{" "}
          <Link component={RouterLink} to="/measurement-quality">
            measurement quality
          </Link>
          .
        </Typography>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
          Reusing profile data
        </Typography>
        <Typography>
          Profile data is available under <Link href={DATASET_LICENSE_URL}>CC BY 4.0</Link>,
          including for commercial use. When sharing, credit Powercalc and its contributors, link to{" "}
          <code>profile_url</code> and the license, and indicate any changes. See the{" "}
          <Link component={RouterLink} to={DATASET_TERMS_PATH}>
            attribution example and earlier licenses
          </Link>
          . This license excludes analytics and change history.
        </Typography>
        <Typography id="api-usage" component="h2" variant="h5" sx={{ fontWeight: 700 }}>
          Using the hosted API
        </Typography>
        <Typography>
          For bulk use, cache the <Link href={API_ENDPOINTS.LIBRARY}>full library</Link> and check{" "}
          <Link href={API_ENDPOINTS.LIBRARY_CHANGES}>library changes</Link> for updates. Identify
          server-side clients with an application name and version in <code>User-Agent</code>.
        </Typography>
        <Typography>
          Keep request rates low. For high-volume commercial integrations, please{" "}
          <Link href={POWERCALC_PROJECT_URL + "/discussions"}>contact the maintainers</Link> before
          launch. We may limit traffic that disrupts the service and cannot guarantee uptime. These
          guidelines apply to API access. You can reuse downloaded data under its license.
        </Typography>
      </Stack>
      <InformationCard
        id="resources-heading"
        title="Data and resources"
        icon={<SourceOutlinedIcon />}
      >
        <Stack sx={{ alignItems: "flex-start", gap: 0.5 }}>
          <ResourceLink to="/research">Research and CSV datasets</ResourceLink>
          <ResourceLink to="/style-guide">Library style guide</ResourceLink>
          {resources.map(([label, href]) => (
            <ResourceLink key={href} href={href}>
              {label}
            </ResourceLink>
          ))}
          <Link
            href="/llms.txt"
            variant="body2"
            underline="hover"
            sx={{ fontWeight: 600, py: 0.75 }}
          >
            llms.txt
          </Link>
        </Stack>
      </InformationCard>
    </Box>
  </>
);

export default Developers;
