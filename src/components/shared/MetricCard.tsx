import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { Box, ButtonBase, Paper, Typography } from "@mui/material";
import type { ReactNode } from "react";

import { numberFormat } from "../../utils/formatters";

type MetricProps = {
  icon: ReactNode;
  value: number;
  label: string;
  children?: ReactNode;
  horizontal?: boolean;
  action?: { label: string; onClick: () => void };
};

export const MetricCard = ({
  icon,
  value,
  label,
  action,
  children,
  horizontal = false,
}: MetricProps) => {
  const content = (
    <Box
      component="span"
      sx={{
        p: { xs: 1.5, sm: 2 },
        display: "flex",
        flexDirection: horizontal ? "row" : { xs: "column", sm: "row" },
        alignItems: horizontal ? "center" : { sm: "center" },
        gap: 1,
        width: "100%",
        textAlign: "left",
        overflowWrap: "anywhere",
      }}
    >
      <Box component="span" sx={{ display: "flex", color: "primary.main" }}>
        {icon}
      </Box>
      <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          component="span"
          variant="h5"
          sx={{ display: "block", fontWeight: 800, lineHeight: 1.2 }}
        >
          {numberFormat.format(value)}
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Box>
      {action && (
        <Typography
          component="span"
          variant="body2"
          color="primary"
          sx={{ display: "inline-flex", alignItems: "center", fontWeight: 600 }}
        >
          {action.label} <ChevronRightIcon fontSize="small" />
        </Typography>
      )}
    </Box>
  );

  return (
    <Paper variant="outlined" sx={{ height: "100%", borderRadius: 2 }}>
      {action ? (
        <ButtonBase
          onClick={action.onClick}
          sx={{
            width: "100%",
            height: "100%",
            borderRadius: "inherit",
            "&:hover": { bgcolor: "action.hover" },
            "&.Mui-focusVisible": { outline: "2px solid", outlineColor: "primary.main" },
          }}
        >
          {content}
        </ButtonBase>
      ) : (
        content
      )}
      {children}
    </Paper>
  );
};
