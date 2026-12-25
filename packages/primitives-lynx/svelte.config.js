// Lynx's Svelte config, for svelte-check, svelte-package and the tests.
import { defineConfig } from "@sohedra/svelte-lynx/svelte-config";

// `test:async` runs the tests in Svelte's async mode.
const async = process.env.SVELTE_ASYNC === "true";

export default defineConfig({ compilerOptions: { experimental: { async } } });
