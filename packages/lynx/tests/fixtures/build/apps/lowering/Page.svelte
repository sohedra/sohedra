<script>
	// Syntax PrimJS refuses or gets wrong, in a module both threads load: each check is true once the
	// build lowers it right. The last runs once Svelte made its classes (the first frame's renderer,
	// the background's boundaries, the `{#if}`'s): only the app's keep private fields in a WeakMap.
	import { fieldHolders } from "./private-fields.js";
	import { Branded, checks } from "./syntax.js";

	const onlyAppFieldsInWeakMaps = () =>
		fieldHolders.length > 0 && fieldHolders.every((holder) => holder instanceof Branded);
</script>

{#if checks.length > 0}<view />{/if}
<text>{[...checks, onlyAppFieldsInWeakMaps()].join(" ")}</text>
