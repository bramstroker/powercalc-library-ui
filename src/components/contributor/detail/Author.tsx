import { Button, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router";

import type { BreadcrumbItem } from "../../../seo/breadcrumbs";
import type { Author as AuthorDetails, ProfileSummary } from "../../../types/PowerProfile";
import { PageBreadcrumbs } from "../../shared/PageBreadcrumbs";

import { AuthorBreakdowns } from "./AuthorBreakdowns";
import { AuthorHero } from "./AuthorHero";
import { AuthorImpact } from "./AuthorImpact";
import { AuthorProfiles } from "./AuthorProfiles";
import { LazyAuthorContributionsChart } from "./LazyAuthorContributionsChart";
import { useAuthorViewModel } from "./useAuthorViewModel";

export type AuthorProps = {
  authorDetails?: AuthorDetails;
  authorProfiles?: ProfileSummary[];
  authorRank?: { rank: number; total: number } | null;
};

export const Author = ({ authorDetails, authorProfiles = [], authorRank = null }: AuthorProps) => {
  const author = useAuthorViewModel({ authorDetails, authorProfiles });

  if (!author.githubUsername || !authorDetails) {
    return (
      <Paper variant="outlined" sx={{ p: 4, textAlign: "center" }}>
        <Typography variant="h5" component="h1">
          Contributor not found
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          This contributor does not exist in the current Powercalc library.
        </Typography>
        <Button component={RouterLink} to="/contributors" sx={{ mt: 2 }}>
          View contributors
        </Button>
      </Paper>
    );
  }

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", to: "/" },
    { label: "Contributors", to: "/contributors" },
    { label: author.displayName },
  ];

  return (
    <>
      <PageBreadcrumbs items={breadcrumbItems} includeStructuredData={false} />
      <Stack sx={{ gap: { xs: 2, sm: 3 } }}>
        <AuthorHero
          achievements={author.achievements}
          authorName={author.displayName}
          authorRank={authorRank}
          contributionCount={author.contributionCount}
          contributorSince={author.contributorSince}
          deviceTypeCount={author.deviceTypes.length}
          githubUsername={author.githubUsername}
          hasContributorTier={author.hasContributorTier}
          manufacturerCount={author.manufacturers.length}
        />
        <AuthorProfiles profiles={authorProfiles} />
        <AuthorImpact
          singleProfile={author.contributionCount === 1}
          usageAvailable={authorProfiles.every((profile) => profile.usageStats.available !== false)}
          reportedSensors={author.reportedSensors}
          knownProfileInstallations={author.knownProfileInstallations}
        />
        {author.showBreakdowns && (
          <AuthorBreakdowns
            contributionCount={author.contributionCount}
            deviceTypes={author.deviceTypes}
            githubUsername={author.githubUsername}
            manufacturers={author.manufacturers}
          />
        )}
        {author.contributionCount > 1 && <LazyAuthorContributionsChart profiles={authorProfiles} />}
      </Stack>
    </>
  );
};
