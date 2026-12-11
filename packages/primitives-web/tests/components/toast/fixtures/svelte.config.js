// The `toast-abandoned-provider.svelte` and `toast-suspending-child.svelte` fixtures use `await` in
// markup, which needs Svelte's `experimental.async`. Only svelte-check (`pnpm check`) reads this
// file; the tests compile them with vitest.config.ts, which turns async on in `--mode async`.
export default {
	compilerOptions: {
		runes: true,
		experimental: { async: true },
	},
};
