import { Box, Link, Typography } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { comparisons } from "../config/comparisons.mjs";
import { studies, studyDate } from "../config/research.mjs";
import { createPageMeta } from "../seo/meta";

const title = "Compare smart home power consumption";
export const meta: MetaFunction = () =>
  createPageMeta({
    path: "/compare",
    title,
    titleSuffix: "Powercalc",
    description:
      "Compare annual electricity use and cost for smart plugs, lighting, speakers, relays, network devices and robot vacuums using Powercalc community measurements.",
  });

const Comparisons = () => {
  const sections = new Set(Object.values(comparisons).map((item) => item.section));
  const grid = { display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 };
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
      <Box sx={grid}>
        {[studies.bulbs, studies.plugs].map(({ path, title: heading, description, published }) => (
          <Link
            key={path}
            component={RouterLink}
            to={path}
            underline="hover"
            sx={{ p: 3, bgcolor: "#364793", color: "#fff", borderRadius: 2 }}
          >
            <Typography variant="overline">Research · {studyDate(published)}</Typography>
            <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
              {heading}
            </Typography>
            <Typography sx={{ mt: 1 }}>{description} →</Typography>
          </Link>
        ))}
      </Box>
      <Link component={RouterLink} to="/research" sx={{ display: "inline-block", mt: 2 }}>
        All research and datasets →
      </Link>
      {[...sections].map((section) => (
        <Box component="section" key={section} sx={{ mt: 4 }}>
          <Typography component="h2" variant="h5" sx={{ fontWeight: 700, mb: 2 }}>
            {section}
          </Typography>
          <Box sx={grid}>
            {Object.entries(comparisons)
              .filter(([, item]) => item.section === section)
              .map(([group, item]) => (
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
                  <Typography component="h3" variant="h6" sx={{ fontWeight: 700 }}>
                    {item.title} →
                  </Typography>
                  <Typography sx={{ mt: 1, color: "text.secondary" }}>
                    {item.description}
                  </Typography>
                </Link>
              ))}
          </Box>
        </Box>
      ))}
    </>
  );
};

export default Comparisons;
