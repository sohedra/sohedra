<!-- An app's own date picker, which isn't one of ours: the element of a Field.Control, and the days it offers. -->
<script lang="ts">
	import { Button, Field } from "../../../../src/index.js";

	let { value = $bindable(), defaultValue }: { value?: string; defaultValue?: string } = $props();
	const days = ["2027-03-05", "2027-03-06"];
</script>

<Field.Control data-testid="due" bind:value {defaultValue}>
	{#snippet render({ props })}
		<view {...props}><text>{value || "Pick a day"}</text></view>
	{/snippet}
</Field.Control>
{#each days as day (day)}
	<Button data-testid={day} ontap={() => (value = day)}><text>{day}</text></Button>
{/each}
