import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import { Avatar, Box, Button, Chip, Link, Paper, Stack, Typography } from "@mui/material";
import { type ReactNode, useState } from "react";
import { Link as RouterLink, type MetaFunction, useNavigate } from "react-router";

import { ContributorTierChip } from "../components/contributor/ContributorTierBadge";
import { AuthorOverview } from "../components/contributor/detail/AuthorOverview";
import { ContributorCard } from "../components/contributor/directory/ContributorCards";
import { ContributorMetrics } from "../components/contributor/directory/ContributorMetrics";
import { NewBadge } from "../components/library/presentation/NewBadge";
import { QualityBadge } from "../components/library/presentation/QualityBadge";
import { ManufacturerLogo } from "../components/manufacturer/logo/ManufacturerLogo";
import { DirectoryCard } from "../components/shared/directory/DirectoryCard";
import { DirectoryEmpty } from "../components/shared/directory/DirectoryEmpty";
import { DirectoryHeader } from "../components/shared/directory/DirectoryHeader";
import {
  DirectoryToolbar,
  directorySortOptions,
} from "../components/shared/directory/DirectoryToolbar";
import { InformationCard } from "../components/shared/InformationCard";
import { PageBreadcrumbs } from "../components/shared/PageBreadcrumbs";
import { RankingTable } from "../components/shared/RankingTable";
import { ResourceLink } from "../components/shared/ResourceLink";
import { SectionHeader } from "../components/shared/SectionHeader";
import { createPageMeta } from "../seo/meta";
import { DeviceType } from "../types/DeviceType";
import { CONTRIBUTOR_TIERS, contributorTierRange } from "../utils/contributorTier";
import { plural } from "../utils/plural";

export const meta: MetaFunction = () =>
  createPageMeta({
    title: "Style guide",
    path: "/style-guide",
    noIndex: true,
    description:
      "The shared components, typography and theme colours used in the Powercalc library.",
  });

const sections = {
  directory: "Directory controls and cards",
  information: "Information cards and links",
  contributors: "Contributor cards and tiers",
  metrics: "Activity and impact",
  rankings: "Ranking tables",
  labels: "Badges and labels",
  type: "Typography",
  colours: "Theme colours",
};

const Section = ({
  id,
  description,
  children,
}: {
  id: keyof typeof sections;
  description: string;
  children: ReactNode;
}) => (
  <Box
    component="section"
    id={id}
    aria-labelledby={id + "-title"}
    sx={{ scrollMarginTop: 88, overflowWrap: "anywhere" }}
  >
    <SectionHeader id={id + "-title"} title={sections[id]} description={description} />
    {children}
  </Box>
);

const items = [
  {
    name: "Signify",
    count: 12,
    to: "/manufacturers/signify",
    icon: (
      <ManufacturerLogo
        manufacturer={{ fullName: "Signify", dirName: "signify", aliases: [] }}
        size={44}
      />
    ),
  },
  {
    name: "IKEA",
    count: 8,
    to: "/manufacturers/ikea",
    icon: (
      <ManufacturerLogo
        manufacturer={{ fullName: "IKEA", dirName: "ikea", aliases: [] }}
        size={44}
      />
    ),
  },
  {
    name: "Light",
    count: 20,
    to: "/device-types/light",
    icon: (
      <Avatar
        variant="rounded"
        sx={{ width: 44, height: 44, bgcolor: "action.hover", color: "primary.main" }}
      >
        <LightbulbOutlinedIcon />
      </Avatar>
    ),
  },
];

const Examples = () => {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<(typeof directorySortOptions)[number]["value"]>("profiles");
  const matches = items
    .filter((item) => item.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.count - a.count));
  return (
    <Box data-testid="style-examples">
      <DirectoryToolbar
        searchLabel="Search examples"
        search={search}
        onSearch={setSearch}
        sort={sort}
        options={directorySortOptions}
        onSort={setSort}
        status={search && plural(matches.length, "matching example")}
      />
      {matches.length === 0 ? (
        <DirectoryEmpty
          title="No examples found"
          description="Try IKEA or Light."
          onReset={() => setSearch("")}
        />
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            gap: 2,
          }}
        >
          {matches.map((item) => (
            <DirectoryCard
              key={item.name}
              heading="h3"
              title={item.name}
              to={item.to}
              icon={item.icon}
              subtitle={plural(item.count, "profile")}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

const tierExamples = [
  { count: 1, range: `1–${CONTRIBUTOR_TIERS[CONTRIBUTOR_TIERS.length - 1].min - 1} profiles` },
  ...CONTRIBUTOR_TIERS.slice()
    .reverse()
    .map(({ tier, min }) => ({ count: min, range: contributorTierRange(tier) })),
];

const ContributorExamples = () => {
  const [count, setCount] = useState(CONTRIBUTOR_TIERS[0].min);
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0,1fr)", sm: "repeat(2,minmax(0,1fr))" },
        alignItems: "center",
        gap: 2,
      }}
    >
      <ContributorCard
        summary={{
          author: { name: "Bram Gerritsen", githubUsername: "bramstroker" },
          profileCount: count,
          manufacturerCount: Math.min(count, 3),
          deviceTypes:
            count === 1 ? [DeviceType.LIGHT] : [DeviceType.LIGHT, DeviceType.SMART_SWITCH],
          firstContributionAt: null,
          latestContributionAt: new Date("2026-08-31T12:00:00Z"),
          latestProfile: null,
        }}
      />
      <Stack role="group" aria-label="Preview contributor tier" sx={{ gap: 0.75 }}>
        {tierExamples.map((example) => (
          <Button
            key={example.count}
            aria-pressed={count === example.count}
            variant="outlined"
            onClick={() => setCount(example.count)}
            sx={{
              justifyContent: "space-between",
              gap: 1,
              flexWrap: "wrap",
              minHeight: 42,
              textTransform: "none",
              "&[aria-pressed=false]": { borderColor: "transparent" },
              "&[aria-pressed=true]": { bgcolor: "action.hover" },
            }}
          >
            {example.count === 1 ? (
              "No badge"
            ) : (
              <ContributorTierChip profileCount={example.count} />
            )}
            <Typography component="span" variant="body2" color="text.secondary">
              {example.range}
            </Typography>
          </Button>
        ))}
      </Stack>
    </Box>
  );
};

const swatches = [
  "primary.main",
  "secondary.main",
  "background.default",
  "background.paper",
  "text.primary",
  "text.secondary",
  "divider",
  "action.hover",
];

const exampleDates = [0, 0, 1, 3, 7, 9, 10, 10, 13, 16, 16, 16, 16, 19, 22, 24, 28, 30].map(
  (month) => new Date(Date.UTC(2024, month, 1)),
);

const MetricExamples = () => {
  const navigate = useNavigate();
  return (
    <Stack sx={{ gap: 2 }}>
      <AuthorOverview
        dates={exampleDates}
        usageAvailable
        reportedSensors={12483}
        knownProfileInstallations={6890}
        deviceTypes={[
          { key: DeviceType.LIGHT, count: 10 },
          { key: DeviceType.SMART_SWITCH, count: 6 },
          { key: DeviceType.FAN, count: 2 },
        ]}
      />
      <ContributorMetrics
        recentProfileCount={18}
        recentContributorCount={9}
        onShowActiveContributors={() => void navigate("/contributors?active=1&sort=recent")}
      />
    </Stack>
  );
};

const StyleGuide = () => (
  <>
    <PageBreadcrumbs
      items={[
        { label: "Home", to: "/" },
        { label: "Developers", to: "/developers" },
        { label: "Style guide" },
      ]}
    />
    <DirectoryHeader
      title="Style guide"
      summary="Live examples from the Powercalc library. Use the theme switch in the header to check both colour schemes."
    />
    <Box
      sx={{
        display: "grid",
        gap: { xs: 3, md: 5 },
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "220px minmax(0, 1fr)" },
        alignItems: "start",
        pt: 2,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Stack
        component="nav"
        aria-label="Style guide sections"
        direction={{ xs: "row", md: "column" }}
        sx={{ position: { md: "sticky" }, top: 88, gap: 1.5, flexWrap: "wrap" }}
      >
        {Object.entries(sections).map(([id, title]) => (
          <Link key={id} href={"#" + id} variant="body2" underline="hover" sx={{ fontWeight: 600 }}>
            {title}
          </Link>
        ))}
      </Stack>
      <Stack spacing={4}>
        <Section
          id="directory"
          description="DirectoryToolbar keeps search first and sorting last. Try an unmatched search to see DirectoryEmpty. Statistics and Analytics pair MetricCards with full-card links to individual reports. Counts here are examples."
        >
          <Examples />
          <Stack direction="row" sx={{ gap: 2, mt: 2, flexWrap: "wrap" }}>
            {["Manufacturers", "Device types", "Contributors", "Statistics", "Analytics"].map(
              (title) => (
                <Link
                  key={title}
                  component={RouterLink}
                  to={"/" + title.toLowerCase().replace(" ", "-")}
                  variant="body2"
                >
                  {title} →
                </Link>
              ),
            )}
          </Stack>
        </Section>
        <Section
          id="information"
          description="Use an InformationCard to explain a topic. Place related actions below the explanation. ResourceLink uses an arrow for a library page and an external link icon for a new tab."
        >
          <InformationCard
            id="example-measurement"
            title="Measuring a light"
            icon={<LightbulbOutlinedIcon />}
            actions={
              <>
                <ResourceLink to="/measurement-quality">Check measurement quality</ResourceLink>
                <ResourceLink href="https://docs.powercalc.nl/contributing/measure/">
                  Read the measurement guide
                </ResourceLink>
              </>
            }
          >
            <Typography>
              Check the model ID, mains voltage and power meter before recording a new profile.
            </Typography>
          </InformationCard>
        </Section>
        <Section
          id="contributors"
          description="Choose a range to preview the medal on ContributorCard and the badge on a contributor’s page. ContributorCounts uses the same labels on both pages. The counts and date here are examples."
        >
          <ContributorExamples />
        </Section>
        <Section
          id="metrics"
          description="AuthorOverview combines usage, device types and monthly contributions. The heatmap shows the exact number of profiles added each month. Below, MetricCard pairs a count with its unit and an optional action. All figures are examples."
        >
          <MetricExamples />
        </Section>
        <Section
          id="rankings"
          description="On narrow screens the share moves below the count. Sensor reports omit the rank to leave room for a second count."
        >
          <RankingTable
            title="Example manufacturer ranking"
            nameLabel="Manufacturer"
            countLabel="Profiles"
            shareLabel="Share of library"
            rows={items.slice(0, 2).map(({ name, to, count }) => ({
              id: to,
              name: (
                <Link component={RouterLink} to={to}>
                  {name}
                </Link>
              ),
              count,
              share: `${(count / 20) * 100}%`,
            }))}
          />
        </Section>
        <Section
          id="labels"
          description="Use a word alongside colour to describe a profile or curve quality. Hover over the badges for more detail."
        >
          <Paper
            variant="outlined"
            sx={{
              display: "flex",
              flexWrap: "wrap",
              p: 2,
              gap: 1.5,
              alignItems: "center",
              borderRadius: 2,
            }}
          >
            <NewBadge />
            <Chip size="small" label="12 profiles" />
            {[98, 80, 40].map((score) => (
              <QualityBadge key={score} score={score} showBand />
            ))}
          </Paper>
        </Section>
        <Section
          id="type"
          description="DirectoryHeader uses one page title with a short summary. Use section headings to group cards and keep supporting details secondary."
        >
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="h5" component="p" sx={{ fontWeight: 750 }}>
              Section heading
            </Typography>
            <Typography variant="subtitle1" component="p" sx={{ fontWeight: 700, mt: 1 }}>
              Card title
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Profile counts and aliases
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Contribution dates and supporting details
            </Typography>
          </Paper>
        </Section>
        <Section
          id="colours"
          description="Use these theme keys in component styles so surfaces, borders and text follow the active colour scheme."
        >
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 184px),1fr))",
            }}
          >
            {swatches.map((key) => (
              <Box key={key}>
                <Box
                  sx={{
                    height: 52,
                    bgcolor: key,
                    borderRadius: 1.5,
                    border: 1,
                    borderColor: "divider",
                  }}
                />
                <Typography
                  component="code"
                  variant="body2"
                  sx={{ fontFamily: "monospace", display: "block", mt: 0.75 }}
                >
                  {key}
                </Typography>
              </Box>
            ))}
          </Box>
        </Section>
      </Stack>
    </Box>
  </>
);

export default StyleGuide;
