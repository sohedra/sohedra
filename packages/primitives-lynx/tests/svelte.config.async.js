// The Svelte config of `--mode async`: Svelte's async mode on.
import { defineConfig } from "@sohedra/lynx/config/svelte";

export default defineConfig({ compilerOptions: { experimental: { async: true } } });
