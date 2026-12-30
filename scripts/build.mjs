import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

import { generateProfileSocialImages } from "./generate-profile-social-images.mjs";
import { fetchLibrary, generateSitemap } from "./generate-sitemap.mjs";

// Finish HTML before starting Sharp workers. React Router has finished writing
// the client directory, so the cards can go directly into their final location.
execFileSync("react-router", ["build"], { stdio: "inherit" });

const library = await fetchLibrary(process.env.LIBRARY_API_URL);
const urls = await generateSitemap({
  library,
  siteUrl: process.env.SITE_URL,
  outputPath: process.env.SITEMAP_OUTPUT,
  redirectsOutputPath: process.env.NGINX_REDIRECTS_OUTPUT,
});
console.log(`Generated sitemap.xml with ${urls} URLs`);
const cards = await generateProfileSocialImages({ library, outDir: resolve("build/client") });
console.log(`Generated ${cards} profile social images`);
