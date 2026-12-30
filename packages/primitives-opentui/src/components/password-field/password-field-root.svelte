<!--
  @component
  Groups all parts of the password field. Doesn't render its own element.
-->
<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { PasswordFieldStore } from "@sohedra/primitives-core/password-field";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PasswordFieldRootContext } from "./password-field-context.js";
	import type { PasswordFieldRootProps } from "./password-field-types.js";

	// 1. Props
	let {
		revealed = $bindable(),
		defaultRevealed,
		onRevealedChange,
		disabled,
		children,
	}: PasswordFieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const passwordField = new PasswordFieldStore<OpenTUITypes>(
		() => ({ id: undefined, defaultRevealed, onRevealedChange, disabled }),
		{
			revealed: bound(
				() => revealed,
				(next) => (revealed = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
			defaultId: sohedraId(uid),
		},
	);
	passwordField.connect();
	PasswordFieldRootContext.set(passwordField);
</script>

{@render children?.()}
