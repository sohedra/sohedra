import { svelteLynx } from "@sohedra/svelte-lynx/testing/vitest";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [svelteLynx()],
	test: { include: ["tests/testing/**/*.test.ts"], restoreMocks: true },
});
