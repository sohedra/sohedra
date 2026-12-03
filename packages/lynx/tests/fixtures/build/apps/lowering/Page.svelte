<script>
	// Syntax PrimJS refuses or gets wrong, in a module both threads load: each check is true once the
	// build lowers it right. The last runs once Svelte made its classes and the page's rune class:
	// only a plain module's class keeps private fields in a WeakMap.
	import { Counter } from "./counter.svelte.ts";
	import { onlyHeldBy } from "./private-fields.js";
	import { Branded, checks } from "./syntax.js";

	const counter = new Counter();
</script>

{#if checks.length > 0}<view />{/if}
<text>{[...checks, counter.double === 2, onlyHeldBy(Branded)].join(" ")}</text>
