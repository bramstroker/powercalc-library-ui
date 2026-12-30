import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import { Box, Button } from "@mui/material";
import { useId, useState, type ReactNode } from "react";

/** Keep secondary links in the static page and within a single tap on small screens. */
export const MobileDetails = ({ label, children }: { label: string; children: ReactNode }) => {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <Button
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded(!expanded)}
        endIcon={
          <KeyboardArrowDownIcon sx={{ transform: expanded ? "rotate(180deg)" : undefined }} />
        }
        sx={{ display: { md: "none" }, minHeight: 40, textTransform: "none", py: 0 }}
      >
        {label}
      </Button>
      <Box id={id} sx={{ display: { xs: expanded ? "contents" : "none", md: "contents" } }}>
        {children}
      </Box>
    </>
  );
};
