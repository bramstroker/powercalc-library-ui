import CurrencyExchangeIcon from "@mui/icons-material/CurrencyExchange";
import Box from "@mui/material/Box";

import { useCurrency } from "../../context/CurrencyContext";
import { currencies } from "../../utils/currency";

export const CurrencySelector = () => {
  const { currency, changeCurrency } = useCurrency();
  return (
    <Box
      sx={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        flexShrink: 0,
        borderRadius: 1,
        "&:hover": { backgroundColor: "rgba(255,255,255,0.12)" },
        "&:focus-within": { outline: "2px solid currentColor", outlineOffset: 2 },
      }}
    >
      <CurrencyExchangeIcon
        sx={{
          position: "absolute",
          left: 9,
          fontSize: 20,
          pointerEvents: "none",
          "@media (max-width: 399px)": { fontSize: 22 },
        }}
      />
      <Box
        component="select"
        aria-label="Electricity currency"
        title={`Currency for electricity prices (${currency})`}
        value={currency}
        onChange={(event) => changeCurrency(event.target.value)}
        sx={{
          width: 96,
          height: 40,
          pl: "36px",
          outline: "none",
          // Keep the native picker over the icon while leaving room for search on small phones.
          "@media (max-width: 399px)": { width: 40, pl: 0, opacity: 0 },
          font: "inherit",
          fontSize: "0.825rem",
          fontWeight: 600,
          borderRadius: 1,
          border: "1px solid rgba(255,255,255,0.36)",
          backgroundColor: "transparent",
          color: "inherit",
          cursor: "pointer",
          "& option": { color: "text.primary", backgroundColor: "background.paper" },
        }}
      >
        {currencies.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </Box>
    </Box>
  );
};
