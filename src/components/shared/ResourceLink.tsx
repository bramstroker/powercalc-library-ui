import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import LaunchIcon from "@mui/icons-material/Launch";
import { Link } from "@mui/material";
import type { ReactNode } from "react";
import { Link as RouterLink } from "react-router";

type Props = { children: ReactNode } & (
  { to: string; href?: never } | { href: string; to?: never }
);

const style = {
  display: "inline-flex",
  alignItems: "center",
  gap: 0.75,
  minHeight: 32,
  fontWeight: 600,
  fontSize: "0.875rem",
  "& svg": { fontSize: 16 },
};

export const ResourceLink = ({ to, href, children }: Props) =>
  to !== undefined ? (
    <Link component={RouterLink} to={to} underline="hover" sx={style}>
      {children}
      <ArrowForwardIcon />
    </Link>
  ) : (
    <Link href={href} target="_blank" rel="noopener noreferrer" underline="hover" sx={style}>
      {children}
      <LaunchIcon />
    </Link>
  );
