import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import { Button, Link } from "@mui/material";
import { Link as RouterLink } from "react-router";

import { plural } from "../../../utils/plural";
import { DirectoryHeader } from "../../shared/directory/DirectoryHeader";

export const ContributorsHero = ({
  contributorCount,
  contributedProfileCount,
}: {
  contributorCount: number;
  contributedProfileCount: number;
}) => (
  <DirectoryHeader
    title="Contributors"
    summary={`${plural(contributorCount, "contributor")}, ${plural(contributedProfileCount, "profile")}`}
    actions={
      <>
        <Link
          href="#recent-activity"
          variant="body2"
          underline="hover"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
        >
          Recent activity <ArrowDownwardIcon sx={{ fontSize: 16 }} />
        </Link>
        <Button
          component={RouterLink}
          to="/contribute"
          variant="outlined"
          size="small"
          sx={{ textTransform: "none", minHeight: 36 }}
        >
          Contribute a profile
        </Button>
      </>
    }
  />
);
