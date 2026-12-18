import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://elijahphifer.com",
  build: { format: "file" },
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
});
