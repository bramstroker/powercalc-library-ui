import BoltIcon from "@mui/icons-material/Bolt";
import ElectricMeterIcon from "@mui/icons-material/ElectricMeter";
import LibraryBooksIcon from "@mui/icons-material/LibraryBooksOutlined";
import { Tooltip } from "@mui/material";
import Link from "@mui/material/Link";
import { Fragment, type ReactNode } from "react";
import { Link as RouterLink } from "react-router";

import { AliasChips } from "../AliasChips";

import { PROFILE_ATTRIBUTE_GROUPS, type ProfileAttribute } from "./types";

export const FilterLink = ({
  filterKey,
  value,
  label,
  children,
}: {
  filterKey: string;
  value: string;
  label: string;
  children: ReactNode;
}) => (
  <Tooltip
    title={`Show all profiles with this ${label.toLowerCase()}`}
    describeChild
    arrow
    placement="top"
  >
    <Link
      component={RouterLink}
      to={`/?${filterKey}=${encodeURIComponent(value)}`}
      prefetch="intent"
      underline="always"
      color="primary"
      sx={{ cursor: "pointer", textDecorationStyle: "dotted" }}
    >
      {children}
    </Link>
  </Tooltip>
);

const ProfileAttributeValue = ({ attribute }: { attribute: ProfileAttribute }) => {
  if (attribute.render && attribute.value != null) {
    return attribute.render(attribute.value);
  }

  if (attribute.label === "Aliases" && attribute.value) {
    return <AliasChips aliases={attribute.value as string[]} />;
  }

  const display = attribute.display ?? ((value: string) => value);

  if (Array.isArray(attribute.value)) {
    const values = attribute.value.map(String);
    if (attribute.stackValues) {
      return (
        <span className="profile-attributes-stackedValues">
          {values.map((value) => (
            <span key={`${attribute.filterKey ?? "v"}-${value}`}>
              {attribute.filterKey ? (
                <FilterLink filterKey={attribute.filterKey} value={value} label={attribute.label}>
                  {display(value)}
                </FilterLink>
              ) : (
                display(value)
              )}
            </span>
          ))}
        </span>
      );
    }

    return (
      <>
        {values.map((value, index) => (
          <Fragment key={`${attribute.filterKey ?? "v"}-${value}`}>
            {attribute.filterKey ? (
              <FilterLink filterKey={attribute.filterKey} value={value} label={attribute.label}>
                {display(value)}
              </FilterLink>
            ) : (
              display(value)
            )}
            {index < values.length - 1 && ", "}
          </Fragment>
        ))}
      </>
    );
  }

  if (attribute.filterKey && attribute.value != null) {
    return (
      <FilterLink
        filterKey={attribute.filterKey}
        value={String(attribute.value)}
        label={attribute.label}
      >
        {display(String(attribute.value))}
      </FilterLink>
    );
  }

  if (attribute.value == null || typeof attribute.value === "object") {
    return null;
  }

  return display(String(attribute.value));
};

const sectionIcons = {
  device: null,
  power: BoltIcon,
  measurement: ElectricMeterIcon,
  library: LibraryBooksIcon,
};

type GridProps = {
  attributes: ProfileAttribute[];
  measurementSettings?: Record<string, unknown> | null;
};

export const ProfileAttributeGrid = ({ attributes, measurementSettings }: GridProps) => (
  <div className="profile-attributes-groups">
    {PROFILE_ATTRIBUTE_GROUPS.map(({ key, label }) => {
      const items = attributes.filter((attribute) => attribute.group === key);
      const settings =
        key === "measurement" && measurementSettings ? Object.entries(measurementSettings) : [];
      if (!items.length && !settings.length) return null;
      const Icon = sectionIcons[key];

      const headingId = `attribute-group-${key}`;
      return (
        <section key={key} data-testid="attribute-group" aria-labelledby={headingId}>
          <h2 id={headingId} className="profile-attributes-heading">
            {Icon && <Icon fontSize="small" />} {label}
          </h2>

          {items.length > 0 && (
            <dl className="profile-attributes-grid">
              {items.map((attribute) => (
                <div
                  className={attribute.wide ? "pc-wide" : undefined}
                  key={`${attribute.label}-${attribute.filterKey ?? ""}`}
                  data-testid="profile-attribute"
                >
                  <dt className="profile-attributes-label">
                    <span>{attribute.label}</span>
                  </dt>
                  <dd className="profile-attributes-value">
                    <ProfileAttributeValue attribute={attribute} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {settings.length > 0 && (
            <details className="pc-measure-settings">
              <summary>Measurement settings ({settings.length})</summary>
              <dl>
                {settings.map(([name, value]) => (
                  <div key={name} data-testid="measure-setting">
                    <dt>{name}:</dt> <dd>{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
        </section>
      );
    })}
  </div>
);
