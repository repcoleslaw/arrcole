import createMDX from '@next/mdx';
import type { NextConfig } from "next";

const withMDX = createMDX({
  extension: /\.mdx?$/,
})

const nextConfig: NextConfig = {
    turbopack: {
    root: __dirname,
  },
  pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
  outputFileTracingIncludes: {
    "/sky-pilot/[file]": ["./playtest/sky-pilot/game.js", "./playtest/sky-pilot/levels.js"],
    "/alien-outpost/[file]": [
      "./playtest/alien-outpost/game.js",
      "./playtest/alien-outpost/config.js",
    ],
  },
};

export default withMDX(nextConfig);
