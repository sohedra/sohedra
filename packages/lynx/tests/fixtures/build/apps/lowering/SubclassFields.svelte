<script>
	// A subclass of Svelte's class with a private field of the same name as one of the base's: each
	// keeps its own only if every module takes its private keys from one counter.
	import { SvelteMap } from "svelte/reactivity";

	class Tracked extends SvelteMap {
		#sources = "mine";
		get own() {
			return this.#sources;
		}
	}

	const map = new Tracked([["a", 1]]);
</script>

<text>{map.get("a")} {map.own}</text>
