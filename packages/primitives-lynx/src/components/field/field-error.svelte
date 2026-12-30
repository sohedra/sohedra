<!--
  @component
  An error message displayed if the field control fails validation. Renders a `<text>` element.
-->
<script lang="ts">
	import { FieldErrorStore } from "@sohedra/primitives-core/field";

	import { FieldRootContext } from "../../foundation/form/index.js";
	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { usePresenceExit } from "../../foundation/presence/index.js";
	import { fieldErrorStateMapping } from "./field-attributes.js";
	import type { FieldErrorProps } from "./field-types.js";

	// 1. Props
	let { match, errors, ref = $bindable(null), ...rest }: FieldErrorProps = $props();

	// 2. Store and context
	const error = new FieldErrorStore<LynxTypes>(() => ({ match, errors }), {
		field: FieldRootContext.get("Field.Error"),
		platform: lynxPlatform,
	});
	error.connect();

	// 3. Shared behaviours
	// The error stays mounted until its exit animations finish.
	const exit = usePresenceExit(error.presence);
</script>

<!-- The message, unless the user gives `children`: several are a line each. -->
{#snippet message()}
	{Array.isArray(error.message) ? error.message.join("\n") : error.message}
{/snippet}

{#if error.presence.mounted}
	<Part
		tag="text"
		bind:ref
		state={error.state}
		attrs={fieldErrorStateMapping}
		{...exit.props}
		user={rest}
		body={rest.children ? undefined : message}
	/>
{/if}
