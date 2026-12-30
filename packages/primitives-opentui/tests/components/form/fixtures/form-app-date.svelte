<!-- An app's own date picker, which isn't one of ours: the element of a Field.Control, and the days it offers. -->
<script lang="ts">
	import type { RenderSnippetProps } from "../../../../src/foundation/kernel/index.js";
	import { Button, Field } from "../../../../src/index.js";

	let { value = $bindable(), defaultValue }: { value?: string; defaultValue?: string } = $props();
	/** What a box takes of the props, which are an `<input>`'s: it refuses an event it doesn't have. */
	function forBox(props: object) {
		const {
			value: _value,
			maxLength: _max,
			onInput: _input,
			onSubmit: _submit,
			...box
		} = props as {
			[key: string]: unknown;
		};
		return box as RenderSnippetProps<unknown>["props"];
	}
	const days = ["2027-03-05", "2027-03-06"];
</script>

<Field.Control id="due" bind:value {defaultValue}>
	{#snippet render({ props })}
		<box {...forBox(props)}><text>{value || "Pick a day"}</text></box>
	{/snippet}
</Field.Control>
{#each days as day (day)}
	<Button id={day} onPress={() => (value = day)}><text>{day}</text></Button>
{/each}
