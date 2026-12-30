import { Box } from "@mui/material";
import { useId } from "react";

import type { useElectricityPrice } from "../../hooks/useElectricityPrice";
import { parseRate } from "../../utils/energy";

export type Tariff = ReturnType<typeof useElectricityPrice>;

export const PriceField = ({ tariff }: { tariff: Tariff }) => {
  const { currency, price, custom, source, updatePrice } = tariff;
  const id = useId();
  const invalid = price !== "" && parseRate(price) === null;
  return (
    <Box
      className="pc-price"
      sx={{
        display: "grid",
        gap: 0.25,
        typography: "caption",
        color: "text.secondary",
        width: "10rem",
        maxWidth: "100%",
        boxSizing: "content-box",
      }}
    >
      <label htmlFor={id}>Electricity price ({currency}/kWh)</label>
      <Box
        id={id}
        component="input"
        inputMode="decimal"
        placeholder="Enter price"
        value={price}
        onChange={(event) => updatePrice(event.target.value)}
        aria-invalid={invalid}
        aria-describedby={id + "-source"}
        maxLength={8}
        sx={{
          font: "inherit",
          fontSize: "1rem",
          lineHeight: 1.5,
          color: "text.primary",
          bgcolor: "background.paper",
          border: 1,
          borderColor: invalid ? "error.main" : "divider",
          px: 1.25,
          py: 0.75,
          borderRadius: 1.5,
          width: "100%",
          boxSizing: "border-box",
          minWidth: 0,
        }}
      />
      <Box sx={{ display: "flex", gap: 0.5, justifyContent: "space-between", flexWrap: "wrap" }}>
        <span id={id + "-source"} role={invalid ? "alert" : undefined}>
          {invalid ? "Enter zero or more." : !price && custom ? "No rate" : source}
        </span>
        {custom && (
          <Box
            component="button"
            type="button"
            onClick={() => updatePrice()}
            aria-label="Reset rate"
            sx={{
              border: 0,
              background: "none",
              color: "primary.main",
              cursor: "pointer",
              font: "inherit",
              p: 0,
              textDecoration: "underline",
            }}
          >
            Reset
          </Box>
        )}
      </Box>
    </Box>
  );
};
