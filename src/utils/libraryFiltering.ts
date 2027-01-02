import type { FacetKey, LibraryFilters, Range, RangeKey } from "../types/LibraryFilters";
import { FACET_KEYS, RANGE_KEYS } from "../types/LibraryFilters";
import type { PowerProfile } from "../types/PowerProfile";

import { getProfileQualityBand } from "./lutQuality";
import { normalizeSearchText } from "./searchText";

export type FacetCount = {
  value: string;
  count: number;
};

/**
 * Supply voltages cluster around two standards, and a profile measured at 232 V and one measured
 * at 228 V belong in the same bucket. Two options are useful to filter on; seven exact numbers are
 * not, which is why the library keeps the number and the grouping lives here.
 */
export const mainsVoltageBand = (voltage: number): string => (voltage < 160 ? "120 V" : "230 V");

/**
 * The values of a profile that a facet can match on. Multi-valued for `colorMode`, which is an
 * array on the profile, and for `author`, where we accept each author's display name or GitHub
 * username so older `?author=` links keep resolving.
 */
export const getFacetValues = (profile: PowerProfile, key: FacetKey): string[] => {
  switch (key) {
    case "deviceType":
      return profile.deviceType ? [profile.deviceType] : [];
    case "colorMode":
      return profile.colorModes ?? [];
    case "qualityBand":
      return [getProfileQualityBand(profile)];
    case "calculationStrategy":
      return profile.calculationStrategy ? [profile.calculationStrategy] : [];
    case "measureMethod":
      return profile.measureMethod ? [profile.measureMethod] : [];
    case "manufacturer":
      return profile.manufacturer.fullName ? [profile.manufacturer.fullName] : [];
    case "measureDevice":
      return profile.measureDevice ? [profile.measureDevice] : [];
    case "author":
      return profile.authors
        .flatMap((author) => [author.name, author.githubUsername])
        .filter(Boolean);
    case "socket":
      return profile.deviceSpecs?.socket ?? [];
    case "formFactor":
      return profile.deviceSpecs?.formFactor ? [profile.deviceSpecs.formFactor] : [];
    case "connectivity":
      return profile.deviceSpecs?.connectivity ?? [];
    case "discovery": {
      // Powercalc defaults to entity discovery when the profile omits discovery_by.
      const method = profile.discoveryBy ?? "entity";
      if (method === "manual") return ["manual"];
      return ["device", "entity", "config_entry"].includes(method) ? ["automatic"] : [];
    }
    case "integration":
      return profile.compatibleIntegrations ?? [];
    case "powerMonitoring": {
      const monitoring = profile.deviceSpecs?.powerMonitoring;
      return monitoring == null ? [] : [monitoring ? "yes" : "no"];
    }
    case "standbySource":
      if (profile.standbyPower == null) return [];
      return [profile.standbyPowerEstimated ? "estimated" : "reported"];
    case "mainsVoltage":
      return profile.mainsVoltage ? [mainsVoltageBand(profile.mainsVoltage)] : [];
  }
};

/**
 * The single value shown in the facet list. `getFacetValues` may return aliases on top of this
 * (an author's GitHub username), which we do not want to list as separate options.
 */
const getFacetLabelValue = (profile: PowerProfile, key: FacetKey): string[] => {
  if (key === "author") {
    return profile.authors.map((author) => author.name).filter(Boolean);
  }
  return getFacetValues(profile, key);
};

const getRangeValue = (profile: PowerProfile, key: RangeKey): number | null | undefined => {
  switch (key) {
    case "standbyPower":
      return profile.standbyPower;
    case "maxPower":
      return profile.maxPower;
    case "maxLoadWatts":
      return profile.deviceSpecs?.maxLoadWatts;
    case "lumens":
      return profile.deviceSpecs?.lumens;
    case "installationCount":
      return profile.usageStats?.available === false
        ? undefined
        : profile.usageStats?.installationCount;
  }
};

const matchesFacet = (profile: PowerProfile, key: FacetKey, selected: string[]): boolean => {
  if (selected.length === 0) {
    return true;
  }
  const values = getFacetValues(profile, key).map((value) => value.toLowerCase());
  return selected.some((value) => values.includes(value.toLowerCase()));
};

const matchesRange = (profile: PowerProfile, key: RangeKey, range: Range): boolean => {
  const value = getRangeValue(profile, key);
  if (value == null) {
    return false;
  }
  return value >= range[0] && value <= range[1];
};

type SearchDocument = {
  fields: string[];
  words: string[];
  brandedModel: string;
  brandedName: string;
  model: string;
  name: string;
  aliases: string[];
  barcodes: string[];
};

type SearchField = {
  normalized: string;
  compact: string;
  words: string[];
};

// Collections carry only the fields needed to identify a device. Full library rows also
// support searching contributor, integration and measurement metadata.
type SearchableProfile = Pick<PowerProfile, "manufacturer" | "modelId" | "name" | "aliases"> &
  Partial<PowerProfile>;

const searchDocumentCache = new WeakMap<SearchableProfile, SearchDocument>();

const joinUnits = (text: string) =>
  text.replace(/\b(\d+) ?(?:lm|lumens?)\b/gu, "$1lm").replace(/\b(\d+) ?(?:v|volts?)\b/gu, "$1v");

const getSearchDocument = (
  profile: SearchableProfile,
  preparedFields: Map<string, SearchField>,
): SearchDocument => {
  const cached = searchDocumentCache.get(profile);
  if (cached) {
    return cached;
  }

  const values = [
    profile.manufacturer.fullName,
    profile.manufacturer.dirName,
    ...profile.manufacturer.aliases,
    profile.modelId,
    profile.name,
    ...profile.aliases,
    ...(profile.legacyIds ?? []),
    profile.deviceType,
    ...(profile.colorModes ?? []),
    profile.measureMethod,
    profile.calculationStrategy,
    ...(profile.compatibleIntegrations ?? []),
    ...(profile.deviceSpecs?.socket ?? []),
    profile.deviceSpecs?.formFactor,
    ...(profile.deviceSpecs?.connectivity ?? []),
    ...(profile.authors ?? []).flatMap((author) => [author.name, author.githubUsername]),
    ...(profile.gtin ?? []),
  ];
  const fields = new Set<string>();
  const words = new Set<string>();
  for (const value of values) {
    if (!value) continue;
    // Brands, aliases and metadata recur across the catalogue. Split and compact each distinct
    // field once per search pass, rather than repeating that work for every profile using it.
    let field = preparedFields.get(value);
    if (!field) {
      const normalized = normalizeSearchText(value);
      field = {
        normalized,
        compact: normalized.replaceAll(" ", ""),
        words: normalized ? joinUnits(normalized).split(" ") : [],
      };
      preparedFields.set(value, field);
    }
    if (!field.normalized) continue;
    fields.add(field.normalized);
    // Keep compact variants too: `tp-link`, `TP Link` and `tplink` should be interchangeable.
    fields.add(field.compact);
    for (const word of field.words) words.add(word);
  }
  // Keep specifications out of substring matching: 800 lm is not 1800 lm, and searching
  // for a numeric model ID should not start returning every device on a 230 V supply.
  if (profile.mainsVoltage != null) words.add(`${profile.mainsVoltage}v`);
  if (profile.deviceSpecs?.lumens != null) words.add(`${profile.deviceSpecs.lumens}lm`);

  const compact = (value: string) => preparedFields.get(value)?.compact ?? "";
  const normalized = (value: string) => preparedFields.get(value)?.normalized ?? "";
  const brand = normalized(profile.manufacturer.fullName);
  const document = {
    fields: [...fields],
    words: [...words],
    brandedModel: `${brand} ${normalized(profile.modelId)}`,
    brandedName: `${brand} ${normalized(profile.name)}`,
    model: compact(profile.modelId),
    name: compact(profile.name),
    aliases: [...profile.aliases, ...(profile.legacyIds ?? [])].map(compact),
    barcodes: (profile.gtin ?? []).map(compact),
  };
  searchDocumentCache.set(profile, document);
  return document;
};

const FUZZY_WORD = /^\p{L}+$/u;

const fuzzyDistanceFor = (word: string): number => {
  if (!FUZZY_WORD.test(word) || word.length < 4) {
    return 0;
  }
  return word.length >= 8 ? 2 : 1;
};

/** Damerau-Levenshtein distance, including the adjacent letter swaps common in typing errors. */
const isWithinEditDistance = (left: string, right: string, maximum: number): boolean => {
  if (Math.abs(left.length - right.length) > maximum) {
    return false;
  }

  let previousPrevious: number[] | undefined;
  let previous = Array.from({ length: right.length + 1 }, (_value, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= right.length; column += 1) {
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      current[column] = Math.min(
        previous[column] + 1,
        current[column - 1] + 1,
        previous[column - 1] + substitutionCost,
      );
      if (
        previousPrevious &&
        row > 1 &&
        column > 1 &&
        left[row - 1] === right[column - 2] &&
        left[row - 2] === right[column - 1]
      ) {
        current[column] = Math.min(current[column], previousPrevious[column - 2] + 1);
      }
    }
    previousPrevious = previous;
    previous = current;
  }

  return previous[right.length] <= maximum;
};

const createWordRanker = (word: string) => {
  if (/^\d+(?:lm|v)$/u.test(word)) {
    return (document: SearchDocument) => (document.words.includes(word) ? 3 : 0);
  }
  const maximumDistance = fuzzyDistanceFor(word);
  // Manufacturer names and metadata words recur across many profiles. Compare each distinct
  // candidate only once per query, including candidates that do not match.
  const candidates = new Map<string, boolean>();
  return (document: SearchDocument): number => {
    if (document.words.includes(word)) return 3;
    if (document.fields.some((field) => field.includes(word))) return 2;
    if (maximumDistance === 0) return 0;
    const fuzzy = document.words.some((candidate) => {
      let matches = candidates.get(candidate);
      if (matches === undefined) {
        matches =
          // "Plus" is a common product suffix on speakers, lights and vacuums.
          !(word === "plug" && candidate === "plus") &&
          !(word === "plus" && candidate === "plug") &&
          FUZZY_WORD.test(candidate) &&
          isWithinEditDistance(word, candidate, maximumDistance);
        candidates.set(candidate, matches);
      }
      return matches;
    });
    return fuzzy ? 1 : 0;
  };
};

/**
 * Matches identity, device, measurement and integration metadata. Every word must match, though
 * not necessarily in the same field, so "amazon echo" finds an Echo whose manufacturer and name
 * each hold one word. Text words tolerate small spelling mistakes; short terms, model identifiers
 * and barcodes remain exact to avoid silently suggesting a different device.
 */
const createSearchRanker = (normalized: string) => {
  const query = normalized.replaceAll(" ", "");
  const rankers = joinUnits(normalized)
    .replace(/\b(?:tp link|wi fi|z wave)\b/gu, (phrase) => phrase.replace(" ", ""))
    .replace(/\bplugs\b/gu, "plug")
    .replace(/\bfirestick\b/gu, "fire stick")
    .split(" ")
    .map(createWordRanker);
  // This cache lives only for the current filter pass, not across an unbounded history of input.
  const preparedFields = new Map<string, SearchField>();
  return (profile: SearchableProfile): number => {
    if (!query) return 1;
    const document = getSearchDocument(profile, preparedFields);
    // The weakest word determines the rank unless the whole query matches an identity.
    let score = 3;
    for (const rankWord of rankers) {
      score = Math.min(score, rankWord(document));
      if (!score) return 0;
    }

    // Prefer the actual manufacturer's product over another device that lists it as an alias.
    const { brandedModel, brandedName, model, name, aliases, barcodes } = document;
    if (normalized === brandedModel || normalized === brandedName) return 7;
    if (query === brandedModel.replaceAll(" ", "") || query === brandedName.replaceAll(" ", ""))
      return 6;
    if (query === model) return 5;
    if (aliases.includes(query) || barcodes.includes(query) || query === name) return 4;
    return score;
  };
};

export const createProfileMatcher = (term: string) => {
  const rank = createSearchRanker(normalizeSearchText(term));
  return (profile: SearchableProfile) => rank(profile) > 0;
};

export const matchesSearch = (profile: PowerProfile, term: string): boolean =>
  createProfileMatcher(term)(profile);

// Grid and disjunctive facets share the expensive text search. Keep only the latest query per
// immutable dataset, so typing cannot retain an unbounded cache of old result sets.
const searchResultsCache = new WeakMap<PowerProfile[], { term: string; rows: PowerProfile[] }>();

export const searchProfiles = (profiles: PowerProfile[], term: string): PowerProfile[] => {
  const normalized = normalizeSearchText(term);
  if (!normalized) return profiles;
  const cached = searchResultsCache.get(profiles);
  if (cached?.term === normalized) return cached.rows;
  const rank = createSearchRanker(normalized);
  // Compute each score once and preserve catalogue order within a rank. The grid can still
  // apply an explicit column sort to these results.
  const rows = profiles
    .map((profile) => ({ profile, score: rank(profile) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ profile }) => profile);
  searchResultsCache.set(profiles, { term: normalized, rows });
  return rows;
};

export type IdentifierMatch = "model" | "barcode" | "alias";

// Check the complete search result before facets or pagination hide another matching profile.
// Product names, partial identifiers and fuzzy matches are not evidence of device identity.
export const identifierMatches = (profiles: PowerProfile[], term: string) => {
  const matches = new Map<PowerProfile, IdentifierMatch>();
  const normalized = normalizeSearchText(term);
  if (!normalized) return matches;
  const query = normalized.replaceAll(" ", "");
  const fields = new Map<string, SearchField>();
  for (const profile of searchProfiles(profiles, term)) {
    const { model, aliases, barcodes } = getSearchDocument(profile, fields);
    const { fullName, dirName, aliases: brands } = profile.manufacturer;
    const identifiers = [query];
    if (normalized.includes(" ")) {
      for (const brand of [fullName, dirName, ...brands]) {
        const prefix = normalizeSearchText(brand) + " ";
        if (normalized.startsWith(prefix)) {
          identifiers.push(normalized.slice(prefix.length).replaceAll(" ", ""));
        }
      }
    }
    if (identifiers.includes(model)) matches.set(profile, "model");
    else if (identifiers.some((id) => barcodes.includes(id))) matches.set(profile, "barcode");
    else if (identifiers.some((id) => aliases.includes(id))) matches.set(profile, "alias");
  }
  return matches;
};

const matchesDate = (value: Date | null | undefined, isoDate: string): boolean => {
  if (!value) {
    return false;
  }
  const threshold = new Date(isoDate);
  if (Number.isNaN(threshold.getTime())) {
    return true;
  }
  return value.getTime() >= threshold.getTime();
};

/**
 * Applies every active filter except the one named in `ignore`. Facet counts are computed with
 * their own facet ignored, so ticking a second box in the same list widens the result set instead
 * of collapsing it to zero.
 */
export const applyFiltersExcept = (
  profiles: PowerProfile[],
  filters: LibraryFilters,
  ignore?: FacetKey | RangeKey | "createdAfter",
): PowerProfile[] =>
  searchProfiles(profiles, filters.search).filter((profile) => {
    for (const key of FACET_KEYS) {
      if (key === ignore) {
        continue;
      }
      if (!matchesFacet(profile, key, filters.facets[key])) {
        return false;
      }
    }
    for (const key of RANGE_KEYS) {
      if (key === ignore) continue;
      if (key === "installationCount" && profile.usageStats?.available === false) continue;
      const range = filters.ranges[key];
      if (range && !matchesRange(profile, key, range)) {
        return false;
      }
    }
    if (
      ignore !== "createdAfter" &&
      filters.createdAfter &&
      !matchesDate(profile.createdAt, filters.createdAfter)
    ) {
      return false;
    }
    return true;
  });

export const applyFilters = (profiles: PowerProfile[], filters: LibraryFilters): PowerProfile[] =>
  applyFiltersExcept(profiles, filters);

type Recovery =
  | { kind: "facet"; key: FacetKey; count: number }
  | { kind: "range"; key: RangeKey; count: number }
  | { kind: "date" | "search"; count: number };

/**
 * For an empty result set, prefer the narrowest useful change that preserves the query.
 * Values within one facet are alternatives, so removing one of several cannot add matches.
 */
export const findFilterRecovery = (
  profiles: PowerProfile[],
  filters: LibraryFilters,
): Recovery | null => {
  const options: Recovery[] = [];
  for (const key of FACET_KEYS) {
    if (filters.facets[key].length) {
      options.push({
        kind: "facet",
        key,
        count: applyFiltersExcept(profiles, filters, key).length,
      });
    }
  }
  for (const key of RANGE_KEYS) {
    if (filters.ranges[key]) {
      options.push({
        kind: "range",
        key,
        count: applyFiltersExcept(profiles, filters, key).length,
      });
    }
  }
  if (filters.createdAfter) {
    options.push({
      kind: "date",
      count: applyFiltersExcept(profiles, filters, "createdAfter").length,
    });
  }

  const best = options.filter((option) => option.count > 0).sort((a, b) => a.count - b.count)[0];
  if (best) return best;
  if (filters.search && options.length) {
    const count = applyFilters(profiles, { ...filters, search: "" }).length;
    if (count) return { kind: "search", count };
  }
  return null;
};

/** Option list for a facet, sorted by descending count then alphabetically. */
export const computeFacetCounts = (profiles: PowerProfile[], key: FacetKey): FacetCount[] => {
  const counts = new Map<string, number>();
  for (const profile of profiles) {
    for (const value of getFacetLabelValue(profile, key)) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
};

/**
 * Slider bounds per numeric facet. Returns nothing for a key when no profile carries a value, so
 * the panel can skip rendering that slider.
 */
export const computeRanges = (profiles: PowerProfile[]): Partial<Record<RangeKey, Range>> => {
  const result: Partial<Record<RangeKey, Range>> = {};
  for (const key of RANGE_KEYS) {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const profile of profiles) {
      const value = getRangeValue(profile, key);
      if (value == null) {
        continue;
      }
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
    if (min <= max) {
      result[key] = [Math.floor(min), Math.ceil(max)];
    }
  }
  return result;
};
