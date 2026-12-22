import { fileURLToPath } from "node:url";
const basePath = "/sayhi_lib_tv";
export default {
  output: "export",
  basePath,
  trailingSlash: true,
  env: { NEXT_PUBLIC_PAGES: basePath },
  turbopack: { root: fileURLToPath(new URL("../", import.meta.url)) },
};
