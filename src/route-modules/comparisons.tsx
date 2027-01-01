import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import { Box, Button, Link, Stack } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { DirectoryCard } from "../components/shared/directory/DirectoryCard";
import { DirectoryHeader } from "../components/shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { SectionHeader } from "../components/shared/SectionHeader";
import { comparisons } from "../config/comparisons.mjs";
import { SITE_URL } from "../config/site";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";
import { START_COMPARING } from "../utils/comparisonSelection";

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
      <DirectoryHeader
        title={title}
        summary="Pick two to four devices from the library or explore a group below. Enter your electricity price to see annual costs."
        actions={
          <Button
            component={RouterLink}
            to={START_COMPARING}
            variant="contained"
            startIcon={<CompareArrowsIcon />}
            sx={{ textTransform: "none" }}
          >
            Choose devices
          </Button>
        }
      />
      <Stack
        component="nav"
        aria-label="Device groups"
        direction="row"
        sx={{ flexWrap: "wrap", gap: 1 }}
      >
        {sections.map(({ id, label }) => (
          <Link
            key={id}
            href={`#${id}`}
            variant="body2"
            underline="hover"
            sx={{
              px: { xs: 1.25, sm: 1.5 },
              py: 1,
              bgcolor: "action.hover",
              borderRadius: 5,
              fontWeight: 600,
            }}
          >
            {label}
          </Link>
        ))}
      </Stack>
      {sections.map(({ id, section }) => {
        const items = entries.filter(([, item]) => item.section === section);
        return (
          <Box
            component="section"
            id={id}
            aria-labelledby={id + "-title"}
            key={section}
            sx={{ mt: { xs: 2.5, md: 4 }, scrollMarginTop: "80px" }}
          >
            <SectionHeader id={id + "-title"} title={section} />
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "1fr",
                  sm: "1fr 1fr",
                  md: items.length === 3 ? "repeat(3, 1fr)" : "1fr 1fr",
                },
                gap: { xs: 1, md: 2 },
              }}
            >
              {items.map(([group, item]) => (
                <DirectoryCard
                  key={group}
                  to={"/compare/" + group}
                  heading="h3"
                  title={item.title}
                  subtitle={
                    <Box sx={{ display: { xs: "none", md: "block" }, mt: 0.75 }}>
                      {item.description}
                    </Box>
                  }
                />
              ))}
            </Box>
          </Box>
        );
      })}
    </>
  );
};

export default Comparisons;
