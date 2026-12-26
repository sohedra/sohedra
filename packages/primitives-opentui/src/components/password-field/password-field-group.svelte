<!--
  @component
  Groups the input with its toggle. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { PasswordFieldRootContext } from "./password-field-context.js";
	import type { PasswordFieldGroupProps } from "./password-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PasswordFieldGroupProps = $props();

	// 2. Store and context
	const passwordField = PasswordFieldRootContext.get("PasswordField.Group");
</script>

<Part bind:ref state={passwordField.state} user={rest} />
