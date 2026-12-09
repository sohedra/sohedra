<!--
  The demo in a Field.Root (`data-testid="root"`) with a Field.Label "Label" (`label`) before it and
  a Field.Description (`description`) and a Field.Error (`error`) after it: `root` is the Field.Root's
  props, `control` the Input's (its `disabled` the Root's); `viaInput` renders it as an Input part.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Field, type FieldRootProps } from "#lib/components/field/index.js";
	import { Input } from "#lib/components/input/index.js";
	import type { PasswordFieldInputState } from "#lib/components/password-field/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import PasswordFieldDemo from "./password-field-demo.svelte";

	type DemoProps = ComponentProps<typeof PasswordFieldDemo>;

	let {
		root = {},
		control = {},
		mounted = true,
		viaInput = false,
		...demo
	}: DemoProps & {
		root?: FieldRootProps;
		control?: NonNullable<DemoProps["input"]>;
		/** `false` leaves the Input out. */
		mounted?: boolean;
		/** Renders the Input through an Input part. */
		viaInput?: boolean;
	} = $props();

	let { disabled: controlDisabled, ...input } = $derived(control);
</script>

{#snippet asInput({ props }: RenderSnippetProps<PasswordFieldInputState>)}
	<Input {...props} />
{/snippet}

<Field.Root data-testid="root" {...root}>
	<Field.Label data-testid="label">Label</Field.Label>
	<PasswordFieldDemo
		{...demo}
		disabled={controlDisabled === true || demo.disabled}
		showInput={mounted}
		input={{ "aria-label": undefined, ...input, ...(viaInput ? { render: asInput } : {}) }}
	/>
	<Field.Description data-testid="description">Description</Field.Description>
	<Field.Error data-testid="error" />
</Field.Root>
