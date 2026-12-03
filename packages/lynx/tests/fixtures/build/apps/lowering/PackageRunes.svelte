<script>
	// A package's rune class, made before the text: only a plain module's class keeps private fields
	// in a WeakMap.
	import { Tally } from "rune-lib";

	import { onlyHeldBy } from "./private-fields.js";
	import { Branded } from "./syntax.js";

	const tally = new Tally();
</script>

<text>{tally.double} {onlyHeldBy(Branded)}</text>
