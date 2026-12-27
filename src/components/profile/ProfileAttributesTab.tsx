import type { PowerProfile } from "../../types/PowerProfile";

import { createDeviceAttributes } from "./attributes/deviceAttributes";
import { createLibraryAttributes } from "./attributes/libraryAttributes";
import { createMeasurementAttributes } from "./attributes/measurementAttributes";
import { createPowerAttributes } from "./attributes/powerAttributes";
import { ProfileAttributeGrid } from "./attributes/ProfileAttributeGrid";
import { isVisibleProfileAttribute } from "./attributes/types";

export const DeviceDetails = ({ profile }: { profile: PowerProfile }) => {
  return (
    <ProfileAttributeGrid
      attributes={createDeviceAttributes(profile).filter(isVisibleProfileAttribute)}
    />
  );
};
export const ProfileAttributesTab = ({ profile }: { profile: PowerProfile }) => {
  const attributes = [
    ...createPowerAttributes(profile),
    ...createMeasurementAttributes(profile),
    ...createLibraryAttributes(profile),
  ];
  return (
    <ProfileAttributeGrid
      attributes={attributes.filter(isVisibleProfileAttribute)}
      measurementSettings={profile.measureSettings}
    />
  );
};
