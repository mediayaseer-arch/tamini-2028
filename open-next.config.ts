import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig({});
config.buildCommand = "npm run build:next";

// If `wrangler deploy` or `opennextjs-cloudflare deploy` is invoked directly in CI
// before `opennextjs-cloudflare build` has been run, automatically run the OpenNext build
// so `.open-next/.build/open-next.config.edge.mjs` and `.open-next/worker.js` exist.
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  !process.env.__OPENNEXT_AUTO_BUILD &&
  Array.isArray(process.argv) &&
  (process.argv.includes("deploy") ||
    process.argv.includes("preview") ||
    process.env.OPEN_NEXT_DEPLOY === "true")
) {
  try {
    const getBuiltin = (process as unknown as {
      getBuiltinModule?: (id: string) => any;
    }).getBuiltinModule;
    const fs = getBuiltin ? getBuiltin("node:fs") : undefined;
    const cp = getBuiltin ? getBuiltin("node:child_process") : undefined;
    const path = getBuiltin ? getBuiltin("node:path") : undefined;

    if (fs && cp && path) {
      const compiledEdgeConfig = path.join(
        process.cwd(),
        ".open-next",
        ".build",
        "open-next.config.edge.mjs",
      );
      if (!fs.existsSync(compiledEdgeConfig)) {
        cp.execSync("npx @opennextjs/cloudflare build", {
          stdio: "inherit",
          cwd: process.cwd(),
          env: {
            ...process.env,
            __OPENNEXT_AUTO_BUILD: "true",
          },
        });
      }
    }
  } catch (error) {
    console.error("[open-next.config] Automatic OpenNext build failed:", error);
  }
}

export default config;
