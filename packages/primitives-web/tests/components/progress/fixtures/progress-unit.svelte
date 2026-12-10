<!--
  A Progress whose getAriaValueText is an inline arrow that reads state a button changes: the demo
  passes the function in from the test, where a change of what it reads isn't Svelte state.
-->
<script lang="ts">
	import { Progress } from "#lib/components/progress/index.js";

	let unit = $state("GB");
</script>

<Progress.Root value={30} getAriaValueText={(formatted) => `${formatted} of ${unit}`} />
<button type="button" onclick={() => (unit = "TB")}>Switch unit</button>
