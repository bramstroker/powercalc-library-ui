import type { PowerProfile } from "../../../types/PowerProfile";
import { formatTimestampUtc } from "../../../utils/dateFormat";

import { Timestamp } from "./AttributeRenderers";
import type { ProfileAttribute } from "./types";

export const createLibraryAttributes = (profile: PowerProfile): ProfileAttribute[] => [
  {
    label: "Created",
    value: formatTimestampUtc(profile.createdAt),
    group: "library",
  },
  {
    label: "Updated",
    value: profile.updatedAt && formatTimestampUtc(profile.updatedAt),
    group: "library",
    render: () => (profile.updatedAt ? <Timestamp date={profile.updatedAt} /> : null),
  },

  { label: "Min version", value: profile.minVersion, group: "library" },

  {
    label: "Compatible integrations",
    filterKey: "integration",
    wide: true,
    value: profile.compatibleIntegrations,
    group: "library",
  },
];
