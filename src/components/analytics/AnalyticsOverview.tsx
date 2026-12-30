import BarChartIcon from "@mui/icons-material/BarChart";
import QueryStatsIcon from "@mui/icons-material/QueryStats";
import TableChartIcon from "@mui/icons-material/TableChart";
import TimelineIcon from "@mui/icons-material/Timeline";
import { Grid, Card, CardContent, CardActions, Typography, Button, Box } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { AnalyticsHeader } from "./AnalyticsHeader";

export const AnalyticsOverview = () => {
  return (
    <>
      <AnalyticsHeader
        title="Usage analytics"
        description="Which profiles and sensors do participating Home Assistant installations use?"
        breadcrumbItems={[{ label: "Home", to: "/" }, { label: "Analytics" }]}
      />

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 6, lg: 3 }}>
          <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <BarChartIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h5" component="h2">
                  Sensor usage
                </Typography>
              </Box>
              <Typography variant="body1" color="text.secondary">
                Compare sensors by device type, calculation strategy or configuration method.
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                size="small"
                component={RouterLink}
                to="/analytics/sensor-dimensions"
                variant="contained"
              >
                View sensor usage
              </Button>
            </CardActions>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 3 }}>
          <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <TimelineIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h5" component="h2">
                  Installation statistics
                </Typography>
              </Box>
              <Typography variant="body1" color="text.secondary">
                See which Home Assistant and Powercalc versions are in use and where installations
                are located.
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                size="small"
                component={RouterLink}
                to="/analytics/installations"
                variant="contained"
              >
                View installation statistics
              </Button>
            </CardActions>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 3 }}>
          <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <TableChartIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h5" component="h2">
                  Profile usage
                </Typography>
              </Box>
              <Typography variant="body1" color="text.secondary">
                Find popular models by the share of installations using each profile.
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                size="small"
                component={RouterLink}
                to="/analytics/profiles"
                variant="contained"
              >
                View profile usage
              </Button>
            </CardActions>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6, lg: 3 }}>
          <Card sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <CardContent sx={{ flexGrow: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <QueryStatsIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h5" component="h2">
                  Usage over time
                </Typography>
              </Box>
              <Typography variant="body1" color="text.secondary">
                Track new installations, analytics opt-ins and changes in sensor counts by day, week
                or month.
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                size="small"
                component={RouterLink}
                to="/analytics/time-series"
                variant="contained"
              >
                View usage over time
              </Button>
            </CardActions>
          </Card>
        </Grid>
      </Grid>
    </>
  );
};
