import CheckIcon from "@mui/icons-material/Check";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import LaunchIcon from "@mui/icons-material/Launch";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { Box, Button, ButtonBase, Link, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { API_BASE_URL } from "../../config/api";

const examples = [
  { title: "Search by model", value: "LTA004", path: "/devices/search?q=LTA004&limit=1" },
  {
    title: "Filter by brand",
    value: "Philips",
    path: "/devices/search?manufacturer=Philips&device_type=light&limit=5",
  },
  {
    title: "Search by GTIN",
    value: "8719514328242",
    path: "/devices/search?q=8719514328242&limit=1",
  },
  { title: "Device details", value: "signify/LTA004", path: "/devices/signify/LTA004" },
];

const snippets = {
  cURL: (url: string) => `curl -fsS '${url}'`,
  JavaScript: (url: string) => `const url = "${url}";
const response = await fetch(url);
if (!response.ok) throw new Error(response.statusText);
console.log(await response.json());`,
  Python: (url: string) => `import json
from urllib.request import Request, urlopen

url = "${url}"
request = Request(url, headers={"User-Agent": "PowercalcExample/1.0"})
with urlopen(request, timeout=10) as response:
    print(json.load(response))`,
};

type Language = keyof typeof snippets;
const languages = Object.keys(snippets) as Language[];

const CopyButton = ({ code }: { code: string }) => {
  const [label, setLabel] = useState("Copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setLabel("Copied");
    } catch {
      setLabel("Select code to copy");
    }
  };

  return (
    <Button
      onClick={() => void copy()}
      aria-live="polite"
      startIcon={label === "Copied" ? <CheckIcon /> : <ContentCopyIcon />}
      size="small"
      sx={{ color: "inherit", textTransform: "none", ml: "auto" }}
    >
      {label}
    </Button>
  );
};

const codeStyle = {
  m: 0,
  px: { xs: 2, sm: 3 },
  py: 2.5,
  fontFamily: 'ui-monospace, "SFMono-Regular", Consolas, monospace',
  fontSize: "0.875rem",
  lineHeight: 1.7,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
};

export const ApiExamples = () => {
  const [selected, setSelected] = useState(examples[0]);
  const [language, setLanguage] = useState<Language>("JavaScript");
  const url = API_BASE_URL + selected.path;
  const code = snippets[language](url);
  const [before, after] = code.split(url);
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["developer-example", url],
    enabled: false,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(url, { signal });
      if (!response.ok) throw new Error(response.statusText);
      return { status: response.status, body: JSON.stringify(await response.json(), null, 2) };
    },
  });

  return (
    <Box
      component="section"
      id="api-examples"
      aria-label="API examples"
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(16rem, 1fr) minmax(0, 2fr)" },
        alignItems: "start",
        gap: { xs: 2, md: 4 },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h2" variant="h5" sx={{ fontWeight: 700, mb: 1.5 }}>
          Try a request
        </Typography>
        <Box
          sx={{
            display: "grid",
            gap: 0.75,
            gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "1fr" },
          }}
        >
          {examples.map((example) => (
            <ButtonBase
              key={example.path}
              aria-pressed={selected === example}
              onClick={() => setSelected(example)}
              sx={{
                borderRadius: 2,
                textAlign: "left",
                justifyContent: "space-between",
                py: 1,
                px: 1.5,
                border: 1,
                borderColor: "divider",
                "&:hover": { bgcolor: "action.hover" },
                "&[aria-pressed=true]": {
                  bgcolor: "rgba(var(--mui-palette-primary-mainChannel) / 0.16)",
                  borderColor: "primary.main",
                },
                "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main" },
              }}
            >
              <Box component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ display: "block", fontWeight: 700 }}
                >
                  {example.title}
                </Typography>
                <Typography
                  component="span"
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontFamily: "monospace" }}
                >
                  {example.value}
                </Typography>
              </Box>
              <ChevronRightIcon
                color={selected === example ? "primary" : "disabled"}
                sx={{ display: { xs: "none", md: "block" } }}
              />
            </ButtonBase>
          ))}
        </Box>
      </Box>

      <Box
        sx={{
          bgcolor: "#151a2b",
          color: "#e5e9f5",
          minWidth: 0,
          borderRadius: 3,
          border: "1px solid #343d55",
          overflow: "hidden",
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            px: { xs: 1, sm: 2 },
            borderBottom: "1px solid #343d55",
            flexWrap: "wrap",
          }}
        >
          {languages.map((item) => (
            <ButtonBase
              key={item}
              aria-pressed={item === language}
              onClick={() => setLanguage(item)}
              sx={{
                py: 1.75,
                px: { xs: 0.75, sm: 1 },
                fontSize: { xs: "0.8rem", sm: "0.875rem" },
                fontWeight: 600,
                color: "#bdc5d9",
                borderBottom: "2px solid transparent",
                "&[aria-pressed=true]": { color: "white", borderColor: "#a9b5ff" },
                "&:hover": { bgcolor: "#2b3350" },
                "&:focus-visible": { outline: "2px solid #a9b5ff", outlineOffset: -3 },
              }}
            >
              {item}
            </ButtonBase>
          ))}
          <CopyButton code={code} key={code} />
        </Stack>
        <Box component="pre" sx={{ ...codeStyle, minHeight: { md: 192 } }}>
          <code>
            {before}
            <span style={{ color: "#91e4c3" }}>{url}</span>
            {after}
          </code>
        </Box>
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: 1,
            px: { xs: 2, sm: 3 },
            pb: 2.5,
          }}
        >
          <Button
            variant="contained"
            disableElevation
            startIcon={<PlayArrowIcon />}
            disabled={isFetching}
            onClick={() => void refetch()}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              color: "#10152c",
              bgcolor: "#acbaff",
              "&:hover": { bgcolor: "#cad2ff" },
              "&.Mui-disabled": { bgcolor: "#343d55", color: "white" },
            }}
          >
            {isFetching ? "Running…" : "Run request"}
          </Button>
          <Link
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ color: "#c5ceff", display: "flex", alignItems: "center", gap: 0.75 }}
            variant="body2"
          >
            Open JSON <LaunchIcon fontSize="inherit" />
          </Link>
        </Stack>
        {isError ? (
          <Typography role="alert" sx={{ px: 3, pb: 2 }}>
            Could not load the response. Retry or open the JSON directly.
          </Typography>
        ) : data ? (
          <Box sx={{ borderTop: "1px solid #343d55" }}>
            <Typography
              role="status"
              variant="body2"
              sx={{ px: { xs: 2, sm: 3 }, pt: 2, color: "#91e4c3", fontWeight: 700 }}
            >
              Response · HTTP {data.status}
            </Typography>
            <Box
              component="pre"
              aria-label="JSON response"
              tabIndex={0}
              sx={{ ...codeStyle, maxHeight: 360, overflow: "auto", pt: 1 }}
            >
              {data.body}
            </Box>
          </Box>
        ) : null}
      </Box>
    </Box>
  );
};
