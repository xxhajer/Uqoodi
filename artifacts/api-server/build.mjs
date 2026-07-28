import { build } from "esbuild";

// Bundle the server entrypoint into a single ESM file.
//
// Real npm dependencies (express, drizzle-orm, pino, @google/genai, etc.)
// are left external and resolved from node_modules at runtime — this avoids
// known bundling issues with packages like pino that use worker threads /
// dynamic requires internally.
//
// Internal "@workspace/*" packages are NOT external: this monorepo does not
// pre-build its lib/* packages, so their TypeScript source is bundled
// directly into the output (matching the "customConditions": ["workspace"]
// setup in tsconfig.base.json, which lets consumers type-check against the
// raw source too).
const bundleWorkspacePackages = {
  name: "bundle-workspace-packages",
  setup(b) {
    b.onResolve({ filter: /^[^./].*/ }, (args) => {
      if (args.path.startsWith("@workspace/")) {
        return null;
      }
      return { path: args.path, external: true };
    });
  },
};

await build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  outfile: "dist/index.mjs",
  sourcemap: true,
  logLevel: "info",
  banner: {
    js: "import { createRequire as __createRequire } from 'node:module'; import { fileURLToPath as __fileURLToPath } from 'node:url'; import { dirname as __dirname_fn } from 'node:path'; const require = __createRequire(import.meta.url); const __filename = __fileURLToPath(import.meta.url); const __dirname = __dirname_fn(__filename);",
  },
  plugins: [bundleWorkspacePackages],
});
