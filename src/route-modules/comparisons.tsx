import { Box, Link, Typography } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { comparisons, STUDY_PATH } from "../config/comparisons.mjs";
import { createPageMeta } from "../seo/meta";

const title = "Compare smart home power consumption";
export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/compare",
    title,
    titleSuffix: "Powercalc",
    description:
      "Compare annual electricity use and cost for smart plugs, bulbs, Philips Hue lights, speakers and robot vacuums using Powercalc community measurements.",
  });

const Comparisons = () => {
  return (
    <>
      <PageBreadcrumbs items={[{ label: "Home", to: "/" }, { label: "Comparisons" }]} />
      <Typography
        variant="h3"
        component="h1"
        sx={{ fontSize: { xs: "1.85rem", sm: "2.6rem" }, fontWeight: 800 }}
      >
        {title}
      </Typography>
      <Typography sx={{ mt: 1, mb: 3 }} color="text.secondary">
        Choose a comparison and enter your electricity price to see annual costs for each model.
      </Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        <Link
          component={RouterLink}
          to={STUDY_PATH}
          underline="hover"
          sx={{ p: 3, bgcolor: "#364793", color: "#fff", borderRadius: 2 }}
        >
          <Typography variant="overline">Research · December 2026</Typography>
          <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
            How much electricity does a smart plug use?
          </Typography>
          <Typography sx={{ mt: 1 }}>
            Explore readings from 57 plugs, check when a timer saves power and download the data →
          </Typography>
        </Link>
        {Object.entries(comparisons).map(([group, item]) => (
          <Link
            key={group}
            component={RouterLink}
            to={"/compare/" + group}
            underline="none"
            sx={{
              p: 3,
              border: 1,
              borderRadius: 2,
              color: "text.primary",
              borderColor: "divider",
              "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
            }}
          >
            <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
              {item.title} →
            </Typography>
            <Typography sx={{ mt: 1, color: "text.secondary" }}>{item.description}</Typography>
          </Link>
        ))}
      </Box>
    </>
  );
};

export default Comparisons;
