import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Meeting search reads transcripts from disk at request time, so the data
  // directory must ship with those routes. Meeting pages are all prerendered
  // (dynamicParams = false) and need none.
  outputFileTracingIncludes: {
    "/meetings/search": ["./data/meetings/**/*"],
    "/api/meetings/search": ["./data/meetings/**/*"],
  },
  async headers() {
    return [
      {
        // Self-hosted fonts (scripts/self-host-fonts.mjs). Each file name
        // carries a hash of its contents, so browsers can keep them for a
        // year, as they did when next/font served them from /_next/static.
        source: "/fonts/:file*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      // beforeFiles so /article/<slug>.md is rewritten before the [slug] page matches it.
      beforeFiles: [
        { source: "/article/:slug.md", destination: "/article/:slug/markdown" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      // "Best of Jackson" lives at /food; /best-of is the address people guess.
      {
        source: "/best-of",
        destination: "/food",
        permanent: true,
      },
      // Sections renamed when the Wire refocused on business, economics,
      // and development. Old section URLs keep working.
      {
        source: "/category/commercial-real-estate",
        destination: "/category/development",
        permanent: true,
      },
      {
        source: "/category/residential-real-estate",
        destination: "/category/real-estate",
        permanent: true,
      },
      // Renamed slug: keep the old URLs (HTML, Markdown, /markdown) working
      // with permanent (301) redirects so links and search results update.
      {
        source: "/article/no-deals-no-dismissals-jackson-gets-trial",
        destination: "/article/jackson-corruption-recording-fight",
        permanent: true,
      },
      {
        source: "/article/no-deals-no-dismissals-jackson-gets-trial.md",
        destination: "/article/jackson-corruption-recording-fight.md",
        permanent: true,
      },
      {
        source: "/article/no-deals-no-dismissals-jackson-gets-trial/markdown",
        destination: "/article/jackson-corruption-recording-fight/markdown",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
