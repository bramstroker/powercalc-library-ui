import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import { Box, Link, Typography } from "@mui/material";
import { type MetaFunction } from "react-router";

import { DirectoryCard } from "../components/shared/directory/DirectoryCard";
import { DirectoryHeader } from "../components/shared/directory/DirectoryHeader";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { ResourceLink } from "../components/shared/ResourceLink";
import { studies, studyDate } from "../config/research.mjs";
import { SITE_URL } from "../config/site";
import { breadcrumbStructuredData } from "../seo/breadcrumbs";
import { DATASET_TERMS_PATH } from "../seo/dataset";
import { createPageMeta } from "../seo/meta";
import { StructuredData } from "../seo/StructuredData";

const title = "Smart home energy research";
const description =
  "Each study uses a fixed set of measurements available as a CSV. Live comparisons can include newer profiles.";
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
    <DirectoryHeader
      title={title}
      summary={
        <>
          {description}{" "}
          <Link href={DATASET_TERMS_PATH}>CSV license and attribution (CC BY 4.0)</Link>
        </>
      }
      actions={<ResourceLink to="/compare">Compare devices in the live library</ResourceLink>}
    />
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" },
        gap: { xs: 2, md: 3 },
      }}
    >
      {articles.map((study) => (
        <Box key={study.path} component="article">
          <DirectoryCard
            to={study.path}
            title={study.title}
            subtitle={
              <Typography
                component="span"
                sx={{ display: "block", mt: 1, fontSize: { xs: "0.875rem", md: "1rem" } }}
              >
                {study.finding}
              </Typography>
            }
            footer={
              <>
                <Typography
                  component="time"
                  dateTime={study.published}
                  variant="body2"
                  color="text.secondary"
                >
                  {studyDate(study.published)}
                </Typography>
                <Link
                  href={"/datasets/" + study.file}
                  download={study.file}
                  aria-label={"Download CSV for " + study.label}
                  underline="hover"
                  variant="body2"
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    fontWeight: 600,
                    minHeight: 36,
                  }}
                >
                  <DownloadOutlinedIcon fontSize="small" />
                  Download CSV
                </Link>
              </>
            }
          />
        </Box>
      ))}
    </Box>
  </>
);

export default Research;
