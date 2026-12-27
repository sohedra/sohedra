<!--
  An app's own date picker, which isn't one of ours: a button that opens a panel of days. It takes
  part in its field as the element of a Field.Control.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	let { value = $bindable(), defaultValue }: { value?: string; defaultValue?: string } = $props();
	let isOpen = $state(false);
	const days = ["2027-03-05", "2027-03-06", "2027-03-07"];
</script>

<Field.Control bind:value {defaultValue}>
	{#snippet render({ props })}
		<button {...props} type="button" class="date" onclick={() => (isOpen = !isOpen)}>
			{value || "Pick a day"}
		</button>
	{/snippet}
</Field.Control>
{#if isOpen}
	<div class="days">
		{#each days as day (day)}
			<button
				type="button"
				onclick={() => {
					value = day;
					isOpen = false;
				}}
			>
				{day}
			</button>
		{/each}
	</div>
{/if}

<style>
	.date {
		width: 240px;
		padding: 8px 12px;
		border-radius: 10px;
	}
	.days {
		display: flex;
	}
</style>
