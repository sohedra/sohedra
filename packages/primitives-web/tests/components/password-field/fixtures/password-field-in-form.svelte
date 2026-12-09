<!--
  The demo in a Field.Root in a Form with a Field.Error (`error`) and a "Submit" button: `root` is
  the Field.Root's props, `control` the Input's; `viaInput` renders the Input through an Input
  part. A submit that gets through is prevented, so the page never navigates.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Field, type FieldRootProps } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Input } from "#lib/components/input/index.js";
	import type { PasswordFieldInputState } from "#lib/components/password-field/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import PasswordFieldDemo from "./password-field-demo.svelte";

	type DemoProps = ComponentProps<typeof PasswordFieldDemo>;

	let {
		root = {},
		control = {},
		viaInput = false,
	}: {
		root?: FieldRootProps;
		control?: NonNullable<DemoProps["input"]>;
		/** Renders the Input through an Input part. */
		viaInput?: boolean;
	} = $props();
</script>

{#snippet asInput({ props }: RenderSnippetProps<PasswordFieldInputState>)}
	<Input {...props} />
{/snippet}

<Form onsubmit={(event) => event.preventDefault()}>
	<Field.Root name="password" {...root}>
		<Field.Label>Password</Field.Label>
		<PasswordFieldDemo
			input={{ "aria-label": undefined, ...control, ...(viaInput ? { render: asInput } : {}) }}
		/>
		<Field.Error data-testid="error" />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
