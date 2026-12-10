<!--
  A field whose control is swapped: by `{#if}`, or by `{#key}`. `outro` gives the outgoing branch
  a sibling with an `out:` transition, which delays its teardown past the new control's effects;
  the demo's swap has no outro and keeps one name and value for both controls.
-->
<script lang="ts">
	import { fade } from "svelte/transition";

	import { Field } from "#lib/components/field/index.js";

	let {
		mode = "if",
		outro = false,
		validate,
		firstPattern,
	}: {
		mode?: "if" | "key";
		outro?: boolean;
		validate?: (value: unknown) => string | null;
		/** A `pattern` for the first control, to make it natively invalid. */
		firstPattern?: string;
	} = $props();

	let second = $state(false);
	let field: { validate(): void } | undefined = $state();

	export function validateField() {
		field?.validate();
	}
</script>

<Field.Root data-testid="root" validationMode="onChange" {validate} bind:this={field}>
	{#if mode === "if"}
		{#if second}
			<Field.Control data-testid="control-b" name="b" defaultValue="b" />
		{:else}
			{#if outro}<span out:fade|global={{ duration: 60 }}>leaving</span>{/if}
			<Field.Control data-testid="control-a" name="a" defaultValue="a" pattern={firstPattern} />
		{/if}
	{:else}
		{#key second}
			{#if outro && !second}<span out:fade|global={{ duration: 60 }}>leaving</span>{/if}
			<Field.Control
				data-testid={second ? "control-b" : "control-a"}
				name={second ? "b" : "a"}
				defaultValue={second ? "b" : "a"}
				pattern={second ? undefined : firstPattern}
			/>
		{/key}
	{/if}
	<Field.Error data-testid="error" />
</Field.Root>
<button type="button" onclick={() => (second = true)}>swap</button>
