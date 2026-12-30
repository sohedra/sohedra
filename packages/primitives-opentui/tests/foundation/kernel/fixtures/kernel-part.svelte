<!-- A Part with options of its own, options that stay its own, and a user's. -->
<script lang="ts">
	import { Part, type PartUserProps } from "../../../../src/foundation/kernel/index.js";

	let { user = {}, hidden = false }: { user?: PartUserProps<object>; hidden?: boolean } = $props();
</script>

{#snippet body()}<text>part</text>{/snippet}

<Part
	id="part"
	state={{}}
	paddingLeft={1}
	paddingTop={1}
	{user}
	after={{ paddingTop: 0 }}
	{hidden}
	{body}
/>
