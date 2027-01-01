import { Box, Link } from "@mui/material";
import { Link as RouterLink } from "react-router";

import type { LibraryChange } from "../../../api/library.api";
import { authorPath } from "../../../utils/urlSlugs.mjs";

export const ContributorLinks = ({ change }: { change: LibraryChange }) => {
  if (change.authors.length === 0) {
    return <Box component="span">a Powercalc contributor</Box>;
  }

  return change.authors.map((author, index) => (
    <Box component="span" key={author.github ?? `${author.name}-${index}`}>
      {index > 0 && ", "}
      {author.github ? (
        <Link
          component={RouterLink}
          to={authorPath(author.github)}
          prefetch="intent"
          underline="hover"
          sx={{ fontWeight: 700 }}
        >
          {author.name || author.github}
        </Link>
      ) : (
        <Box component="span" sx={{ color: "text.primary", fontWeight: 700 }}>
          {author.name}
        </Box>
      )}
    </Box>
  ));
};
