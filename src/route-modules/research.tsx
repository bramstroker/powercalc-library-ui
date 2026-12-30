import { Box, Link, Typography } from "@mui/material";
import { Link as RouterLink, type MetaFunction } from "react-router";

import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { studies, studyDate } from "../config/research.mjs";
import { SITE_URL } from "../config/site";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";

const title = "Smart home energy research";
const description =
  "Our smart bulb, plug and speaker studies use fixed sets of measurements. Download the CSV for each study. Live comparisons can include newer profiles.";
const breadcrumbs = [{ label: "Home", to: "/" }, { label: "Research" }];
const articles = Object.values(studies);

export const meta: MetaFunction = () =>
  createPageMeta({ path: "/research", title, titleSuffix: "Powercalc", description });

const Research = () => (
  <>
    <StructuredData
      graph={[
        breadcrumbStructuredData(breadcrumbs),
        {
          "@type": "CollectionPage",
          "@id": SITE_URL + "/research",
          name: title,
          description,
          url: SITE_URL + "/research",
          hasPart: articles.map((study) => ({
            "@type": "Article",
            "@id": SITE_URL + study.path + "#article",
            headline: study.title,
            datePublished: study.published,
            url: SITE_URL + study.path,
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
    <Typography color="text.secondary" sx={{ mt: 1, mb: 4, maxWidth: "74ch" }}>
      {description}
    </Typography>
    {articles.map((study) => (
      <Box
        key={study.path}
        component="article"
        sx={{
          borderTop: 1,
          borderColor: "divider",
          py: 3,
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "12rem 1fr auto" },
          gap: { xs: 1, md: 3 },
          alignItems: "baseline",
        }}
      >
        <Typography
          component="time"
          dateTime={study.published}
          variant="overline"
          color="text.secondary"
          sx={{ fontWeight: 700 }}
        >
          {studyDate(study.published)}
        </Typography>
        <Box>
          <Typography component="h2" variant="h5" sx={{ fontWeight: 700 }}>
            <Link component={RouterLink} to={study.path} underline="hover" color="inherit">
              {study.title} →
            </Link>
          </Typography>
          <Typography sx={{ mt: 1, maxWidth: "74ch" }} color="text.secondary">
            {study.description}
          </Typography>
        </Box>
        <Link
          href={"/datasets/" + study.file}
          download={study.file}
          aria-label={"Download CSV for " + study.label}
        >
          Download CSV ↓
        </Link>
      </Box>
    ))}
    <Typography sx={{ mt: 2 }}>
      Looking for a specific model?{" "}
      <Link component={RouterLink} to="/compare">
        Compare devices in the live library →
      </Link>
    </Typography>
  </>
);

export default Research;
