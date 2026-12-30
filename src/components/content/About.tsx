import CodeOutlinedIcon from "@mui/icons-material/CodeOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import PolicyOutlinedIcon from "@mui/icons-material/PolicyOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
import SourceOutlinedIcon from "@mui/icons-material/SourceOutlined";
import UpdateOutlinedIcon from "@mui/icons-material/UpdateOutlined";
import { Typography } from "@mui/material";
import Grid from "@mui/material/Grid";

import { API_ENDPOINTS } from "../../config/api";
import { DATASET_LICENSE_URL, POWERCALC_PROJECT_URL } from "../../seo/dataset";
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
          title="License"
          icon={<PolicyOutlinedIcon />}
          actions={<ResourceLink href={DATASET_LICENSE_URL}>Read the MIT License</ResourceLink>}
        >
          <Typography>
            The Powercalc project and profile dataset are available under the permissive MIT
            License. You may use, copy, modify and redistribute the data subject to the license
            notice and conditions.
          </Typography>
        </InformationCard>
      </Grid>
    </Grid>
  </>
);
