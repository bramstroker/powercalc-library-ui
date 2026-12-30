import { Box, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { comparisons } from "../config/comparisons.mjs";
import { SITE_URL } from "../config/site";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";

const title = "Compare smart home power consumption";
const description =
  "Compare annual electricity use and cost for smart plugs, lighting, speakers, soundbars, relays, network devices and robot vacuums using Powercalc community measurements.";
const breadcrumbs = [{ label: "Home", to: "/" }, { label: "Comparisons" }];
const entries = Object.entries(comparisons);
const sections = [
  {
    id: "switches",
    label: "Plugs & switches",
    section: comparisons["smart-plugs"].section,
  },
  {
    id: "lighting",
    label: "Lighting",
    section: comparisons["smart-bulbs"].section,
  },
  {
    id: "audio",
    label: "Speakers",
    section: comparisons.soundbars.section,
  },
  { id: "other", label: "Network & appliances", section: comparisons["network-devices"].section },
];

export const meta: MetaFunction = () =>
  createPageMeta({ path: "/compare", title, titleSuffix: "Powercalc", description });

const Comparisons = () => {
  const grid = {
    display: "grid",
    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
    gap: { xs: 1, md: 2 },
  };
  return (
    <>
      <StructuredData
        graph={[
          breadcrumbStructuredData(breadcrumbs),
          {
            "@type": "CollectionPage",
            name: title,
            description,
            url: SITE_URL + "/compare",
            hasPart: entries.map(([group, item]) => ({
              "@type": "WebPage",
              name: item.title,
              url: SITE_URL + "/compare/" + group,
            })),
          },
        ]}
      />
      <PageBreadcrumbs items={breadcrumbs} includeStructuredData={false} />
      <Typography
        variant="h3"
        component="h1"
        sx={{ fontSize: { xs: "1.85rem", sm: "2.6rem" }, fontWeight: 800 }}
      >
        {title}
      </Typography>
      <Typography sx={{ mt: 1 }} color="text.secondary">
        Compare models in the current library. Enter your electricity price to see annual costs.
      </Typography>
      <Stack
        component="nav"
        aria-label="Device groups"
        direction="row"
        sx={{ mt: 1.5, flexWrap: "wrap", gap: 1 }}
      >
        {sections.map(({ id, label }) => (
          <Link
            key={id}
            href={`#${id}`}
            variant="body2"
            underline="hover"
            sx={{ px: 1.5, py: 1, bgcolor: "action.hover", borderRadius: 5, fontWeight: 600 }}
          >
            {label}
          </Link>
        ))}
      </Stack>
      {sections.map(({ id, section }) => (
        <Box
          component="section"
          id={id}
          key={section}
          sx={{ mt: { xs: 2.5, md: 4 }, scrollMarginTop: "80px" }}
        >
          <Typography
            component="h2"
            variant="h5"
            sx={{ fontWeight: 700, fontSize: { xs: "1.25rem", md: "1.5rem" }, mb: 1.5 }}
          >
            {section}
          </Typography>
          <Box sx={grid}>
            {entries
              .filter(([, item]) => item.section === section)
              .map(([group, item]) => (
                <Link
                  key={group}
                  component={RouterLink}
                  to={"/compare/" + group}
                  underline="none"
                  sx={{
                    p: { xs: 1.5, md: 2.5 },
                    border: 1,
                    borderRadius: 2,
                    color: "text.primary",
                    borderColor: "divider",
                    "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
                  }}
                >
                  <Typography
                    component="h3"
                    variant="h6"
                    sx={{ fontWeight: 700, fontSize: { xs: "1rem", md: "1.25rem" } }}
                  >
                    {item.title}&nbsp;→
                  </Typography>
                  <Typography
                    sx={{ mt: 1, color: "text.secondary", display: { xs: "none", md: "block" } }}
                  >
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
