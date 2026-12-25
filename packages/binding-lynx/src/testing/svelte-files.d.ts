// As Svelte declares it, whose own `svelte-check` on TypeScript 7 takes out of the installed Svelte.
declare module "*.svelte" {
	import type { SvelteComponent } from "svelte";
	import type { LegacyComponentType } from "svelte/legacy";

	const component: LegacyComponentType;
	type component = SvelteComponent;
	export default component;
}
