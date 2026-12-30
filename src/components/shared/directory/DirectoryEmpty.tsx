import SearchOffIcon from "@mui/icons-material/SearchOff";
import { Button, Paper, Typography } from "@mui/material";

export const DirectoryEmpty = ({
  title,
  description,
  onReset,
}: {
  title: string;
  description: string;
  onReset: () => void;
}) => (
  <Paper
    variant="outlined"
    sx={{ p: 3, textAlign: "center", overflowWrap: "anywhere", borderRadius: 2 }}
  >
    <SearchOffIcon color="action" fontSize="large" />
    <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
      {title}
    </Typography>
    <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>
      {description}
    </Typography>
    <Button variant="outlined" sx={{ mt: 2, textTransform: "none" }} onClick={onReset}>
      Clear search and filters
    </Button>
  </Paper>
);
