import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://www.the-playground.app",
  output: "static",
  trailingSlash: "never",
  build: {
    format: "file",
  },
});
