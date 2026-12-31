<!--
  A pressable part six cells wide, with nothing in it, so a press lands on the box itself, or with a
  `label` at its start. A text lies beside it.
-->
<script lang="ts">
	import { useButton } from "../../../../src/foundation/button/index.js";
	import { Part, type PartUserProps } from "../../../../src/foundation/kernel/index.js";

	let {
		disabled = false,
		user = {},
		heard = [],
		label = "",
	}: {
		label?: string;
		disabled?: boolean;
		user?: PartUserProps<object>;
		heard?: string[];
	} = $props();

	const button = useButton(() => ({ disabled }));
</script>

{#snippet body()}
	{#if label}<text>{label}</text>{/if}
{/snippet}

<box width={20} height={4} flexDirection="row">
	<Part
		id="part"
		width={6}
		height={2}
		state={{}}
		onPress={() => heard.push("own")}
		{user}
		after={button.after}
		{body}
	/>
	<text>beside</text>
</box>
