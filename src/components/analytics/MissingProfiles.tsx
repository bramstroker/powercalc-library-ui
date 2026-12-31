import {
  Box,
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

import { useLibraryPagination } from "../../hooks/useLibraryPagination";
import { useUrlSearchParams } from "../../hooks/useUrlSearchParams";
import { missingProfilesQuery } from "../../queries/analytics.query";

import { RankedBars } from "./RankedBars";
import { ReportError } from "./ReportError";

export const MissingProfiles = ({ names }: { names: Record<string, string> }) => {
  const { data, isError, refetch } = useQuery(missingProfilesQuery());
  const { searchParams, updateSearchParams } = useUrlSearchParams();
  const search = searchParams.get("q") ?? "";
  const term = search.trim().toLowerCase();
  const brand = (name: string) => (Object.hasOwn(names, name) ? names[name] : name);
  const rows = (data ?? []).filter(({ manufacturer, model }) =>
    [manufacturer, brand(manufacturer), model].some((value) => value.toLowerCase().includes(term)),
  );
  const { page, pageSize, setPagination } = useLibraryPagination(rows.length);
  const start = page * pageSize;

  if (!data)
    return isError ? (
      <ReportError report="missing profiles" retry={() => void refetch()} />
    ) : (
      <Typography role="status">Loading missing profiles…</Typography>
    );
  if (!data.length)
    return (
      <Typography>No unmatched model has reached five reporting installations yet.</Typography>
    );

  return (
    <>
      <Box sx={{ mb: 1 }}>
        <Typography component="h2" variant="h6" sx={{ fontWeight: 700 }}>
          Most reported missing models
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Ranked by reporting installations. One installation can report several models.
        </Typography>
        <RankedBars
          title="Missing models by installations"
          rows={data.slice(0, 10).map((item) => ({
            id: item.manufacturer + ":" + item.model,
            label: `${brand(item.manufacturer)} ${item.model}`,
            value: item.installation_count,
            formatted: item.installation_count.toLocaleString(),
          }))}
        />
      </Box>
      <TextField
        label="Search manufacturer or model"
        size="small"
        type="search"
        sx={{ my: 2, width: "100%", maxWidth: 400 }}
        value={search}
        onChange={(event) => {
          updateSearchParams({ q: event.target.value || null, page: null });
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
