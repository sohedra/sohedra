// `field-late-labels.svelte` uses `await` in markup, which needs Svelte's `experimental.async`.
// Only svelte-check (`pnpm check`) reads this file; the tests compile it with vitest.config.ts,
// which turns async on in `--mode async`, the only mode that imports it.
export default {
	compilerOptions: {
		runes: true,
		experimental: { async: true },
	},
};
