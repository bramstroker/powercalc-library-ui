import { Link, Stack, Typography } from "@mui/material";

import { plural } from "../../utils/plural";

type Props = {
  profiles: number;
  manufacturers: number;
  deviceTypes: number;
  profilesHref?: string;
};

export const ContributorCounts = ({
  profiles,
  manufacturers,
  deviceTypes,
  profilesHref,
}: Props) => (
  <Stack
    direction="row"
    sx={{ flexWrap: "wrap", columnGap: 1.5, rowGap: 0.5, alignItems: "baseline" }}
  >
    {profilesHref ? (
      <Link
        href={profilesHref}
        aria-label="View contributed profiles"
        variant="body2"
        sx={{ fontWeight: 700 }}
      >
        {plural(profiles, "profile")}
      </Link>
    ) : (
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {plural(profiles, "profile")}
      </Typography>
    )}
    <Typography variant="body2" color="text.secondary">
      {plural(manufacturers, "manufacturer")}
    </Typography>
    <Typography variant="body2" color="text.secondary">
      {plural(deviceTypes, "device type")}
    </Typography>
  </Stack>
);
