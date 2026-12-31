<!--
  @component
  A button that reveals and hides the password. Renders a `<view>` element.
-->
<script lang="ts">
	import { PasswordFieldToggleStore } from "@sohedra/primitives-core/password-field";
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { attachmentProps, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import {
		PasswordFieldRootContext,
		PasswordFieldToggleContext,
	} from "./password-field-context.js";
	import type { PasswordFieldToggleProps } from "./password-field-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: PasswordFieldToggleProps = $props();

	// 2. Store and context
	const passwordField = PasswordFieldRootContext.get("PasswordField.Toggle");
	const toggle = new PasswordFieldToggleStore<LynxTypes>(() => ({ disabled }), {
		root: passwordField,
	});
	PasswordFieldToggleContext.set(toggle);

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: toggle.disabled, selected: toggle.state.revealed }));

	// 4. Own wiring
	let element: LynxElement | null = null;
	const attachment = attachmentProps((node: LynxElement) => {
		element = node;
		return () => (element = null);
	});
	function ontap(event: PressEvent) {
		if (element) {
			toggle.press(event, element);
		}
	}
</script>

<!-- A press on it keeps the keyboard open, and the caret where it is. -->
<Part
	bind:ref
	state={toggle.state}
	ignore-focus={true}
	{ontap}
	{...attachment}
	user={rest}
	after={button.after}
/>
