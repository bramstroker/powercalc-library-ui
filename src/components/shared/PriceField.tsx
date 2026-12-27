import { Box } from "@mui/material";

import { useCurrency } from "../../context/CurrencyContext";
import { parseRate } from "../../utils/energy";

export const PriceField = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) => {
  const { currency } = useCurrency();
  const invalid = value !== "" && parseRate(value) === null;
  return (
    <Box
      component="label"
      sx={{
        display: "inline-flex",
        flexDirection: "column",
        gap: 0.5,
        typography: "caption",
        color: "text.secondary",
      }}
    >
      Electricity price ({currency}/kWh)
      <Box
        component="input"
        inputMode="decimal"
        placeholder="Enter price"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={invalid}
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
          width: "9rem",
        }}
      />
      {invalid && <span role="alert">Enter a price of zero or more.</span>}
    </Box>
  );
};
