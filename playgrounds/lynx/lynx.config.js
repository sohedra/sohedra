// The playground's build: rspeedy, the Lynx build engine's own CLI, with the Svelte plugin.
// `pnpm build` writes `dist/main.lynx.bundle` and `dist/primitives.lynx.bundle`; `pnpm dev` serves
// them to Lynx Explorer and prints a QR code of the address to scan with it.
// In JavaScript: rspeedy reads a TypeScript one with TypeScript 6 or older.

import { pluginQRCode } from "@lynx-js/qrcode-rsbuild-plugin";
import { defineConfig } from "@lynx-js/rspeedy";
import { pluginSvelteLynx } from "@sohedra/svelte-lynx/rsbuild";

export default defineConfig({
	source: { entry: { main: "./src/index.ts", primitives: "./src/primitives/index.ts" } },
	plugins: [
		pluginQRCode({
			// Lynx Explorer opens the page without its own toolbar.
			schema: (url) => `${url}?fullscreen=true`,
		}),
		pluginSvelteLynx(),
	],
});
