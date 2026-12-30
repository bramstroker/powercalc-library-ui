import { StatisticsAggregator } from "./StatisticsAggregator";

export const TopContributors = () => {
  return (
    <StatisticsAggregator
      title="Top contributors by profile count"
      note="A profile counts once for each GitHub contributor it credits, so shares can add up to more than 100%."
      breadcrumbLabel="Top contributors"
      nameColumnLabel="Contributor"
      propertyPath="authors"
      valueExtractor={(profile) =>
        profile.authors.map((author) => author.githubUsername).filter(Boolean)
      }
      filterQueryParam="author"
    />
  );
};
