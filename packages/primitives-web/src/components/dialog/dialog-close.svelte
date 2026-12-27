<!--
  @component
  A button that closes the dialog. Renders a `<button>` element.
-->
<script lang="ts">
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { createChangeEventDetails, Part } from "../../foundation/kernel/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogCloseProps, DialogCloseState } from "./dialog-types.js";

	// 1. Props
	let {
		disabled = false,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: DialogCloseProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Close");

	// 3. Shared behaviours
	const button = useButton(() => ({
		disabled,
		focusableWhenDisabled: false,
		native: nativeButton,
	}));

	// 4. Own wiring
	const state: DialogCloseState = $derived({ disabled });

	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		dialog.pressClose({ disabled }, createChangeEventDetails(REASONS.closePress, event));
	};
</script>

<Part tag="button" bind:ref {state} {onclick} user={rest} after={button.after} />
