<!-- An app's own search field: a frame that shows focus, a mark and an Input. -->
<script lang="ts">
	import { Field, Input, type InputProps } from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let { value = $bindable(), ref = $bindable(null), ...input }: InputProps = $props();
</script>

<Field.Root>
	{#snippet children({ state })}
		<box id="frame" border flexDirection="row" gap={1} width={24}>
			<text>/</text>
			<Input id="search" bind:value bind:ref flexGrow={1} placeholder="Search" {...input} />
		</box>
		<text id="search says">{stateWords(state)}</text>
	{/snippet}
</Field.Root>
