<!--
  @component
  Clears the value when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { ComboboxClearStore } from "@sohedra/primitives-core/combobox";

	import { type PressEvent, useButton } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { usePresenceExit } from "../../foundation/presence/index.js";
	import { comboboxClearStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import { focusComboboxControl } from "./combobox-focus.js";
	import type { ComboboxClearProps, ComboboxClearState } from "./combobox-types.js";

	// 1. Props
	let {
		disabled = false,
		keepMounted = false,
		ref = $bindable(null),
		children,
		...rest
	}: ComboboxClearProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Clear");
	const clear = new ComboboxClearStore<LynxTypes>(() => ({ disabled }), {
		combobox,
		scheduler: lynxPlatform.scheduler,
	});
	clear.connect();

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: clear.disabled, tabStop: false }));
	const exit = usePresenceExit(clear.presence);

	// 4. Own wiring
	/** Clears the input, the selection and the highlight. The input keeps focus, or takes it on a desktop. */
	function ontap(event: PressEvent) {
		if (clear.press(event)) {
			focusComboboxControl(combobox);
		}
	}
	// The combobox reads the button: a press on it isn't outside the combobox.
	const attachment = attachmentProps((element) => {
		combobox.elements.setClear(element);
		return () => combobox.elements.setClear(null);
	});
</script>

<!-- The user's `children`, else an "x". -->
{#snippet content({ state }: { state: ComboboxClearState })}
	{#if children}
		{@render children({
			state,
		})}
	{:else}
		<text>x</text>
	{/if}
{/snippet}

{#if keepMounted || clear.presence.mounted}
	<Part
		bind:ref
		state={clear.state}
		attrs={comboboxClearStateMapping}
		ignore-focus
		{...exit.props}
		{ontap}
		{...attachment}
		user={rest}
		after={button.after}
		body={content}
	/>
{/if}
