<!--
  A Form of `fields` (Field.Roots with Field.Control or Switch controls, an optional Field.Error,
  a Fieldset.Root or a `portal` container), Submit and an optional Reset; a window listener stops
  every submit, and `onWindowSubmit` sees whether it was still going ahead.
-->
<script lang="ts" module>
	import type { ValidityFlag } from "@sohedra/primitives-core/foundation/form";

	export type ControlSpec = {
		kind?: "input" | "switch";
		props?: Record<string, unknown>;
	};

	export type FieldSpec = {
		/** The `{#each}` key (default: the index). */
		key?: string | number;
		root?: Record<string, unknown>;
		/** Default: one Field.Control. */
		controls?: ControlSpec[];
		/** A Field.Error: its test id, `match` and content. */
		error?: { testid?: string; match?: boolean | ValidityFlag; text?: string };
		/** Wraps the field in a Fieldset.Root with these props. */
		fieldset?: Record<string, unknown>;
		/** Moves the field into this container (React's `createPortal`), keeping it in the Form. */
		portal?: HTMLElement;
	};
</script>

<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Fieldset } from "#lib/components/fieldset/index.js";
	import { Form } from "#lib/components/form/index.js";
	import SwitchRoot from "#lib/components/switch/switch-root.svelte";

	let {
		fields = [],
		form = {},
		reset = false,
		onWindowSubmit,
	}: {
		fields?: FieldSpec[];
		form?: Form.Props;
		reset?: boolean;
		onWindowSubmit?: (goingAhead: boolean) => void;
	} = $props();

	let formComponent: ReturnType<typeof Form> | undefined = $state();

	/** The Form's `validate`, reached with `bind:this`. */
	export function validate(fieldName?: string) {
		formComponent?.validate(fieldName);
	}
</script>

<svelte:window
	onsubmit={(event) => {
		onWindowSubmit?.(!event.defaultPrevented);
		event.preventDefault();
	}}
/>

{#snippet field(spec: FieldSpec)}
	<Field.Root {...spec.root}>
		{#each spec.controls ?? [{}] as control, index (index)}
			{#if control.kind === "switch"}
				<SwitchRoot {...control.props} />
			{:else}
				<Field.Control {...control.props} />
			{/if}
		{/each}
		{#if spec.error}
			{#if spec.error.text !== undefined}
				<Field.Error data-testid={spec.error.testid ?? "error"} match={spec.error.match}
					>{spec.error.text}</Field.Error
				>
			{:else}
				<Field.Error data-testid={spec.error.testid ?? "error"} match={spec.error.match} />
			{/if}
		{/if}
	</Field.Root>
{/snippet}

<Form bind:this={formComponent} {...form}>
	{#each fields as spec, index (spec.key ?? index)}
		{#if spec.portal}
			{@const portal = spec.portal}
			<div {@attach (element) => portal.append(element)}>{@render field(spec)}</div>
		{:else if spec.fieldset}
			<Fieldset.Root {...spec.fieldset}>{@render field(spec)}</Fieldset.Root>
		{:else}
			{@render field(spec)}
		{/if}
	{/each}
	<button type="submit">Submit</button>
	{#if reset}
		<button type="reset">Reset</button>
	{/if}
</Form>
