<!--
  @component
  Groups the password input and its visibility toggle. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { passwordFieldStateMapping } from "./password-field-attributes.js";
	import { PasswordFieldRootContext } from "./password-field-context.js";
	import type { PasswordFieldGroupProps } from "./password-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PasswordFieldGroupProps = $props();

	// 2. Store and context
	const passwordField = PasswordFieldRootContext.get("PasswordField.Group");
</script>

<Part
	tag="div"
	bind:ref
	state={passwordField.state}
	attrs={passwordFieldStateMapping}
	user={rest}
/>
