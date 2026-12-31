import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useLibraryPagination } from "../../hooks/useLibraryPagination";
import { missingProfilesQuery } from "../../queries/analytics.query";

export const MissingProfiles = ({ names }: { names: Record<string, string> }) => {
  const { data, isError, refetch } = useQuery(missingProfilesQuery());
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const brand = (name: string) => (Object.hasOwn(names, name) ? names[name] : name);
  const rows = (data ?? []).filter(({ manufacturer, model }) =>
    [manufacturer, brand(manufacturer), model].some((value) => value.toLowerCase().includes(term)),
  );
  const { page, pageSize, setPagination } = useLibraryPagination(rows.length);
  const start = page * pageSize;

  if (isError)
    return (
      <Alert severity="warning" action={<Button onClick={() => void refetch()}>Retry</Button>}>
        Could not load missing profiles.
      </Alert>
    );
  if (!data) return <Typography role="status">Loading missing profiles…</Typography>;
  if (!data.length)
    return (
      <Typography>No unmatched model has reached five reporting installations yet.</Typography>
    );

  return (
    <>
      <TextField
        label="Search manufacturer or model"
        size="small"
        type="search"
        sx={{ my: 2, width: "100%", maxWidth: 400 }}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          if (page) setPagination({ page: 0, pageSize });
        }}
      />
      <Table
        aria-label="Missing profiles"
        size="small"
        sx={{ "& th, & td": { px: { xs: 0.5, sm: 2 }, py: 1 } }}
      >
        <TableHead>
          <TableRow>
            <TableCell>Model</TableCell>
            <TableCell align="right" sortDirection="desc">
              Installations
            </TableCell>
            <TableCell align="right">Devices</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.slice(start, start + pageSize).map((row) => (
            <TableRow key={row.manufacturer + ":" + row.model} hover>
              <TableCell component="th" scope="row" sx={{ overflowWrap: "anywhere" }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                  {brand(row.manufacturer)}
                </Typography>
                {row.model}
              </TableCell>
              <TableCell align="right">{row.installation_count.toLocaleString()}</TableCell>
              <TableCell align="right">{row.count.toLocaleString()}</TableCell>
            </TableRow>
          ))}
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={3}>No models match your search.</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {rows.length > pageSize && (
        <TablePagination
          component="div"
          count={rows.length}
          page={page}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[pageSize]}
          onPageChange={(_, next) => {
            setPagination({ page: next, pageSize });
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </>
  );
};
