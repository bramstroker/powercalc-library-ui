import CloseIcon from "@mui/icons-material/Close";
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Stack,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useId, useState } from "react";

import { numberFormat } from "../../../utils/formatters";
import { RankingTable } from "../../shared/RankingTable";

import type { DistributionRow } from "./InstallationDistribution";

type Props = {
  title: string;
  column: string;
  rows: DistributionRow[];
};

export const DistributionDialog = ({ title, column, rows }: Props) => {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("md"));
  const close = () => setOpen(false);

  return (
    <>
      <Button
        size="small"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        sx={{ textTransform: "none" }}
      >
        View all
      </Button>
      <Dialog
        open={open}
        onClose={close}
        maxWidth="md"
        fullWidth
        fullScreen={fullScreen}
        aria-labelledby={titleId}
      >
        <DialogTitle
          id={titleId}
          sx={{ pr: 7, pl: { xs: 1.5, sm: 3 }, fontSize: { xs: "1.1rem", sm: "1.25rem" } }}
        >
          {title} ({rows.length})
          <IconButton
            aria-label="close"
            onClick={close}
            sx={{ position: "absolute", right: 8, top: 8 }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 1, sm: 2 } }}>
          <RankingTable
            title={title}
            nameLabel={column}
            countLabel="Installations"
            shareLabel="Share of installations"
            rows={rows.map(({ id, label, icon, count, percentage }) => ({
              id,
              name: icon ? (
                <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
                  {icon}
                  {label}
                </Stack>
              ) : (
                label
              ),
              count: numberFormat.format(count),
              share: `${percentage.toFixed(2)}%`,
            }))}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};
