import type { PowerProfile } from "../../types/PowerProfile";

type SortValue = string | number | Date | null | undefined;

export const librarySortColumns = {
  deviceType: { label: "Device type", value: (row) => row.deviceType },
  manufacturer: { label: "Manufacturer", value: (row) => row.manufacturer.fullName },
  modelId: { label: "Model", value: (row) => row.modelId },
  name: { label: "Name", value: (row) => row.name },
  authors: {
    label: "Contributors",
    value: (row) => row.authors.map((author) => author.name).join(", "),
  },
  measureMethod: { label: "Measure method", value: (row) => row.measureMethod },
  measureDevice: { label: "Measure device", value: (row) => row.measureDevice },
  standbyPower: { label: "Standby power", value: (row) => row.standbyPower },
  standbyPowerOn: { label: "Standby power on", value: (row) => row.standbyPowerOn },
  maxPower: { label: "Max power", value: (row) => row.maxPower },
  updatedAt: { label: "Updated", value: (row) => row.updatedAt },
  createdAt: { label: "Created", value: (row) => row.createdAt },
  calculationStrategy: { label: "Calculation strategy", value: (row) => row.calculationStrategy },
  subProfileCount: { label: "Sub profiles", value: (row) => row.subProfileCount },
  installationCount: {
    label: "Installations",
    value: (row) => (row.usageStats.available === false ? null : row.usageStats.installationCount),
  },
  lutQualityScore: { label: "LUT quality", value: (row) => row.lutQuality?.score },
} satisfies Record<string, { label: string; value: (row: PowerProfile) => SortValue }>;

type SortField = keyof typeof librarySortColumns;
const isSortField = (field: string | null): field is SortField =>
  field != null && Object.hasOwn(librarySortColumns, field);

export type LibrarySortModel = { field: SortField; sort: "asc" | "desc" }[];

export const librarySortModel = (
  field: string | null,
  direction: string | null,
  usageAvailable: boolean,
): LibrarySortModel =>
  isSortField(field) &&
  (field !== "installationCount" || usageAvailable) &&
  (direction === "asc" || direction === "desc")
    ? [{ field, sort: direction }]
    : [];

const collator = new Intl.Collator();

// Match the grid's ascending order, including empty cells first. Equal values retain API order.
const compare = (a: SortValue, b: SortValue) => {
  if (a == null || b == null) return a == null ? (b == null ? 0 : -1) : 1;
  return typeof a === "string" ? collator.compare(a, String(b)) : Number(a) - Number(b);
};

export const sortLibraryRows = (rows: PowerProfile[], model: LibrarySortModel) => {
  const order = model[0];
  if (!order) return rows;
  const getValue = librarySortColumns[order.field].value;
  const direction = order.sort === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => direction * compare(getValue(a), getValue(b)));
};
