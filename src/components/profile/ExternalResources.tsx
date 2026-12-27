import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { Box, Link, Stack, Typography } from "@mui/material";

import resources from "../../config/profileResources.json";
import type { PowerProfile } from "../../types/PowerProfile";
import { productUrlLabel } from "../../utils/profilePresentation";

const zigbee2mqtt: Record<string, string> = resources.zigbee2mqtt;
const blakadder: Record<string, string> = resources.blakadder;

type Device = Pick<PowerProfile, "manufacturer" | "modelId" | "deviceSpecs" | "productUrl">;

export const ExternalResources = ({ profile }: { profile: Device }) => {
  const links = [];
  if (profile.deviceSpecs?.connectivity?.includes("zigbee")) {
    const key = `${profile.manufacturer.dirName}/${profile.modelId}`;
    if (zigbee2mqtt[key]) {
      links.push({
        name: "Zigbee2MQTT",
        description: "Pairing and configuration",
        href: `https://www.zigbee2mqtt.io/devices/${zigbee2mqtt[key]}.html`,
      });
    }
    if (blakadder[key]) {
      links.push({
        name: "Blakadder",
        description: "Zigbee compatibility",
        href: `https://zigbee.blakadder.com/${blakadder[key]}.html`,
      });
    }
  }
  if (profile.productUrl) {
    links.push({
      name: productUrlLabel(profile.productUrl),
      description: "Manufacturer’s product page",
      href: profile.productUrl,
    });
  }
  if (!links.length) return null;

  return (
    <Box
      component="section"
      aria-labelledby="external-resources"
      sx={{
        mt: 2,
        px: 2,
        py: 1.5,
        border: 1,
        borderRadius: 2,
        borderColor: "divider",
        bgcolor: "background.paper",
      }}
    >
      <Typography id="external-resources" variant="overline" component="h2" color="text.secondary">
        External resources
      </Typography>
      <Stack spacing={1}>
        {links.map(({ name, description, href }) => (
          <Link
            key={href}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            variant="body2"
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              fontWeight: 700,
              overflowWrap: "anywhere",
            }}
          >
            <span>
              {name}
              <Typography
                component="span"
                variant="caption"
                color="text.secondary"
                sx={{ display: "block" }}
              >
                {description}
              </Typography>
            </span>
            <OpenInNewIcon sx={{ fontSize: 16 }} />
          </Link>
        ))}
      </Stack>
    </Box>
  );
};
