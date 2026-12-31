<!--
  @component
  A button that reveals and hides the password. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { PasswordFieldToggleStore } from "@sohedra/primitives-core/password-field";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { attachmentProps, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import {
		PasswordFieldRootContext,
		PasswordFieldToggleContext,
	} from "./password-field-context.js";
	import type { PasswordFieldToggleProps } from "./password-field-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: PasswordFieldToggleProps = $props();

	// 2. Store and context
	const passwordField = PasswordFieldRootContext.get("PasswordField.Toggle");
	const toggle = new PasswordFieldToggleStore<OpenTUITypes>(() => ({ disabled }), {
		root: passwordField,
	});
	PasswordFieldToggleContext.set(toggle);

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: toggle.disabled }));

	// 4. Own wiring
	let element: OpenTUIElement | null = null;
	const attachment = attachmentProps((node: OpenTUIElement) => {
		element = node;
		return () => (element = null);
	});
	function onPress(event: PressEvent) {
		if (element) {
			toggle.press(event, element);
		}
	}

	const renderer = useRenderer();
	// A press keeps focus, and the caret, in the focused input, so the user keeps typing.
	function onMouseDown(event: MouseEvent) {
		if (renderer.currentFocusedRenderable?.id === passwordField.inputId) {
			event.preventDefault();
		}
	}
</script>

<Part
	bind:ref
	state={toggle.state}
	{onPress}
	{onMouseDown}
	{...attachment}
	user={rest}
	after={button.after}
/>
