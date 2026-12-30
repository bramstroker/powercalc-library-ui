import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PolicyOutlinedIcon from "@mui/icons-material/PolicyOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
import SourceOutlinedIcon from "@mui/icons-material/SourceOutlined";
import UpdateOutlinedIcon from "@mui/icons-material/UpdateOutlined";
import { Link, Typography } from "@mui/material";
import Grid from "@mui/material/Grid";

import { API_ENDPOINTS } from "../../config/api";
import { SITE_URL } from "../../config/site";
import { DATASET_CREDIT, DATASET_LICENSE_URL, POWERCALC_PROJECT_URL } from "../../seo/dataset";
import { DirectoryHeader } from "../shared/directory/DirectoryHeader";
import { InformationCard } from "../shared/InformationCard";
import { PageBreadcrumbs } from "../shared/PageBreadcrumbs";
import { ResourceLink } from "../shared/ResourceLink";

const PROFILE_LIBRARY_SOURCE_URL = `${POWERCALC_PROJECT_URL}/tree/master/profile_library`;
const ANALYTICS_DOCUMENTATION_URL = "https://docs.powercalc.nl/misc/analytics/";
const VIEWER_SOURCE_URL = "https://github.com/bramstroker/powercalc-library-ui";

export const About = () => (
  <>
    <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "About" }]} />

    <DirectoryHeader
      title="About the profile data"
      summary="Powercalc uses community measurements to estimate electricity use for devices that don’t report their own power consumption."
    />
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="maintainers-heading"
          title="Who maintains it"
          icon={<GroupsOutlinedIcon />}
          actions={<ResourceLink to="/contributors">Meet the contributors</ResourceLink>}
        >
          <Typography>
            Community members measure their devices and submit the results publicly. Powercalc
            maintainers review each contribution before adding it to the library.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="provenance-heading"
          title="Data provenance"
          icon={<SourceOutlinedIcon />}
          actions={
            <>
              <ResourceLink href={PROFILE_LIBRARY_SOURCE_URL}>Browse the source data</ResourceLink>
              <ResourceLink to="/measurement-quality">Understand measurement quality</ResourceLink>
            </>
          }
        >
          <Typography>
            Each device in the public <code>profile_library</code> directory has a{" "}
            <code>model.json</code> file with its model ID, measurement method and calculation
            strategy. Some strategies also use CSV files of readings.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="refresh-heading"
          title="Refresh frequency"
          icon={<UpdateOutlinedIcon />}
          actions={<ResourceLink to="/whats-new">See what’s new</ResourceLink>}
        >
          <Typography>
            The library and analytics pages refresh every hour. Accepted changes appear on the first
            refresh after the public API has the new data.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="privacy-heading"
          title="Analytics and privacy"
          icon={<PrivacyTipOutlinedIcon />}
          actions={
            <>
              <ResourceLink to="/analytics">View aggregated insights</ResourceLink>
              <ResourceLink href={ANALYTICS_DOCUMENTATION_URL}>
                Read the privacy details
              </ResourceLink>
            </>
          }
        >
          <Typography>
            Powercalc analytics is optional, aggregated and disabled by default. It can report
            counts such as profile, device-type and strategy usage, but not device names, Home
            Assistant credentials, power readings, IP addresses or precise locations.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="api-heading"
          title="API and source"
          icon={<CodeOutlinedIcon />}
          actions={
            <>
              <ResourceLink to="/developers">Explore the API</ResourceLink>
              <ResourceLink href={API_ENDPOINTS.LIBRARY}>
                Download the full library JSON
              </ResourceLink>
              <ResourceLink href={POWERCALC_PROJECT_URL}>View the Powercalc source</ResourceLink>
              <ResourceLink href={VIEWER_SOURCE_URL}>View this site’s source</ResourceLink>
            </>
          }
        >
          <Typography>
            Use the public API to look up individual devices or download the complete library as
            JSON.
          </Typography>
        </InformationCard>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <InformationCard
          id="license-heading"
          title="Profile data license"
          icon={<PolicyOutlinedIcon />}
        >
          <Typography>
            You can share and adapt device profiles, measurements and research CSVs, including for
            commercial use. We publish this data on the site and through the API under{" "}
            <Link href={DATASET_LICENSE_URL}>
              Creative Commons Attribution 4.0 International (CC BY 4.0)
            </Link>
            .
          </Typography>
          <Typography sx={{ mt: 1.5 }}>
            When sharing, credit Powercalc and the contributors, link to the source and license, and
            indicate any changes. Keep existing credits, notices and descriptions of earlier
            changes. For a single device or study, link to its page. For the full dataset, you can
            use this credit.
          </Typography>
          <Typography
            component="blockquote"
            sx={{ my: 1.5, pl: 2, borderLeft: 3, borderColor: "divider" }}
          >
            <Link href={SITE_URL + "/"}>Powercalc profile library</Link> by {DATASET_CREDIT},
            licensed under <Link href={DATASET_LICENSE_URL}>CC BY 4.0</Link>.
          </Typography>
          <Typography>
            This license covers the rights Powercalc and its contributors can grant. It excludes
            usage analytics and third-party logos. The integration software and earlier MIT-only
            contributions retain their{" "}
            <Link href={POWERCALC_PROJECT_URL + "/blob/master/LICENSE"}>MIT License</Link>. Keep the
            MIT notice with copies or substantial portions of that material.
          </Typography>
        </InformationCard>
      </Grid>
    </Grid>
  </>
);
