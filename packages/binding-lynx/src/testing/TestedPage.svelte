<!-- The page a test renders: the component, with the props and contexts the test gives it. -->
<script lang="ts">
	import { setContext, untrack } from "svelte";

	import type { Tested } from "./tested-page.svelte.ts";

	let { tested }: { tested: Tested } = $props();

	const Shown = untrack(() => tested.component);
	untrack(() => {
		for (const [key, value] of tested.context) {
			setContext(key, value);
		}
	});
</script>

<Shown {...tested.props} />
