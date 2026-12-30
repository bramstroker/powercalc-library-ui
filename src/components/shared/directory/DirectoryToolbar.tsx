import ClearIcon from "@mui/icons-material/Clear";
import SearchIcon from "@mui/icons-material/Search";
import {
  Box,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import { useId, useRef, type ReactNode } from "react";

export const directorySortOptions = [
  { value: "profiles", label: "Most profiles" },
  { value: "name", label: "Name A–Z" },
] as const;

type Props<T extends string> = {
  searchLabel: string;
  compact?: boolean;
  search: string;
  onSearch: (value: string) => void;
  sort: T;
  options: readonly { value: T; label: string }[];
  onSort: (value: T) => void;
  filter?: ReactNode;
  status?: ReactNode;
};

export const DirectoryToolbar = <T extends string>({
  searchLabel,
  compact = false,
  search,
  onSearch,
  sort,
  options,
  onSort,
  filter,
  status,
}: Props<T>) => {
  const inline = compact && !filter;
  const sortLabel = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <Box sx={{ mb: 2 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: inline
              ? "minmax(0, 1fr) 7rem"
              : filter
                ? "repeat(2, minmax(0, 1fr))"
                : "minmax(0, 1fr)",
            sm: filter ? "minmax(0, 1fr) 10rem 11rem" : "minmax(0, 1fr) 12rem",
          },
          ...(!inline && {
            "@media (max-width: 369px)": { gridTemplateColumns: "minmax(0, 1fr)" },
          }),
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        <TextField
          size="small"
          fullWidth
          name="q"
          inputRef={inputRef}
          placeholder={searchLabel}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          sx={{ gridColumn: { xs: inline ? "auto" : "1 / -1", sm: "auto" } }}
          slotProps={{
            htmlInput: { "aria-label": searchLabel },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label="Clear search"
                    onClick={() => {
                      onSearch("");
                      inputRef.current?.focus();
                    }}
                  >
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />
        {filter}
        <FormControl size="small" fullWidth>
          <InputLabel id={sortLabel}>Sort by</InputLabel>
          <Select<T>
            labelId={sortLabel}
            value={sort}
            label="Sort by"
            onChange={(event) => {
              const selected = options.find((option) => option.value === event.target.value);
              if (selected) onSort(selected.value);
            }}
          >
            {options.map(({ value, label }) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
      <Typography
        component="div"
        className="pending-count"
        role="status"
        variant="body2"
        color="text.secondary"
        sx={{
          "&:not(:empty)": {
            mt: 1.5,
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
          },
        }}
      >
        {status}
      </Typography>
    </Box>
  );
};
