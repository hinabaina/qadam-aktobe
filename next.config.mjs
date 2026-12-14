// Static export: the whole site is HTML, CSS and JS files, so it runs on any static
// hosting (GitHub Pages) without a server or database. Set NEXT_PUBLIC_BASE_PATH
// when the site lives in a sub-folder, e.g. /qadam-aktobe on GitHub Pages.
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const config = {
  output: "export",
  basePath: base,
  trailingSlash: true,
  poweredByHeader: false,
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 2 },
};
export default config;
