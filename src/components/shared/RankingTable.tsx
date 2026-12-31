import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import type { ReactNode } from "react";

type RankingTableProps = {
  title: string;
  nameLabel: string;
  countLabel: string;
  shareLabel: string;
  showRank?: boolean;
  emphasis?: "count" | "share" | "secondaryCount";
  secondaryCountLabel?: string;
  rows: {
    id: string;
    name: ReactNode;
    count: string | number;
    share: string;
    secondaryCount?: string | number;
  }[];
};

const separateShare = { display: { xs: "none", sm: "table-cell" } };
const inlineShare = {
  display: { xs: "block", sm: "none" },
  color: "text.secondary",
  fontSize: "0.75rem",
  fontWeight: 400,
};

export const RankingTable = ({
  title,
  nameLabel,
  countLabel,
  shareLabel,
  showRank = true,
  emphasis = "count",
  secondaryCountLabel,
  rows,
}: RankingTableProps) => (
  <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
    <Table
      aria-label={title}
      sx={{
        fontVariantNumeric: "tabular-nums",
        "& .MuiTableCell-root": {
          px: { xs: 0.75, sm: 2 },
          py: { xs: 1, sm: 1.5 },
        },
        "& .rank": {
          width: "1%",
          textAlign: "center",
          color: "text.secondary",
          whiteSpace: "nowrap",
        },
        "& thead th": { bgcolor: "action.hover", fontWeight: 700, lineHeight: 1.4 },
        "& tbody th": { overflowWrap: "anywhere", fontWeight: 400 },
        "& tbody tr:last-child > *": { borderBottom: 0 },
        "& tbody tr:focus-within": { bgcolor: "action.hover" },
      }}
    >
      <TableHead>
        <TableRow>
          {showRank && <TableCell className="rank">Rank</TableCell>}
          <TableCell>{nameLabel}</TableCell>
          <TableCell align="right" sx={{ width: { xs: "34%", sm: "auto" } }}>
            {countLabel}
            <Box component="span" sx={inlineShare}>
              {shareLabel}
            </Box>
          </TableCell>
          <TableCell align="right" sx={separateShare}>
            {shareLabel}
          </TableCell>
          {secondaryCountLabel && <TableCell align="right">{secondaryCountLabel}</TableCell>}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map(({ id, name, count, share, secondaryCount }, index) => (
          <TableRow key={id} hover>
            {showRank && <TableCell className="rank">{index + 1}</TableCell>}
            <TableCell component="th" scope="row">
              {name}
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: emphasis === "count" ? 600 : 400 }}>
              {count}
              <Box
                component="span"
                sx={{
                  ...inlineShare,
                  ...(emphasis === "share" && { fontWeight: 600, color: "text.primary" }),
                }}
              >
                {share}
              </Box>
            </TableCell>
            <TableCell
              align="right"
              sx={{ ...separateShare, fontWeight: emphasis === "share" ? 600 : 400 }}
            >
              {share}
            </TableCell>
            {secondaryCountLabel && (
              <TableCell
                align="right"
                sx={{ fontWeight: emphasis === "secondaryCount" ? 600 : 400 }}
              >
                {secondaryCount}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);
