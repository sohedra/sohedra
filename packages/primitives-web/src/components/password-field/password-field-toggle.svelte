<!--
  @component
  A button that toggles the password's visibility. Renders a `<button>` element.

  Label it with `aria-label` or text outside the indicator, which is hidden from assistive
  technology. Its pressed state is announced, so keep the label the same while it is pressed.
-->
<script lang="ts">
	import { PasswordFieldToggleStore } from "@sohedra/primitives-core/password-field";
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { Part, treeRoot, type WebTypes } from "../../foundation/kernel/index.js";
	import {
		PasswordFieldRootContext,
		PasswordFieldToggleContext,
	} from "./password-field-context.js";
	import type { PasswordFieldToggleProps } from "./password-field-types.js";

	// 1. Props
	let {
		disabled,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: PasswordFieldToggleProps = $props();

	// 2. Store and context
	const passwordField = PasswordFieldRootContext.get("PasswordField.Toggle");
	const toggle = new PasswordFieldToggleStore<WebTypes>(() => ({ disabled }), {
		root: passwordField,
	});
	PasswordFieldToggleContext.set(toggle);

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: toggle.disabled, native: nativeButton }));

	// 4. Own wiring
	// A pointer press keeps focus, and the caret, in the focused input, so the user keeps typing. A
	// key press has no `mousedown` and leaves focus on the toggle. The toggle's own root reports
	// the focused element inside a closed shadow root too.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => {
		const focused = treeRoot(event.currentTarget)?.activeElement;
		if (event.button === 0 && focused && focused.id === passwordField.inputId) {
			event.preventDefault();
		}
	};
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		toggle.press(event, event.currentTarget);
	};
</script>

<Part
	tag="button"
	bind:ref
	state={toggle.state}
	aria-pressed={toggle.state.revealed}
	aria-controls={passwordField.inputId}
	{onmousedown}
	{onclick}
	user={rest}
	after={[button.after, nativeButton ? { type: "button" } : undefined]}
/>
