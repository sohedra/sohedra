<!--
  @component
  Clears the value when clicked. Renders a `<button>` element.
-->
<script lang="ts">
	import { ComboboxClearStore } from "@sohedra/primitives-core/combobox";
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		attachRef,
		isHTMLElement,
		Part,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { attachPresenceExit } from "../../foundation/presence/index.js";
	import { comboboxClearStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxClearProps, ComboboxClearState } from "./combobox-types.js";

	// 1. Props
	let {
		nativeButton = true,
		disabled = false,
		keepMounted = false,
		ref = $bindable(null),
		children,
		...rest
	}: ComboboxClearProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Clear");
	const clear = new ComboboxClearStore<WebTypes>(() => ({ disabled }), {
		combobox,
		scheduler: webScheduler,
	});
	clear.connect();

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: clear.disabled, native: nativeButton }));

	// 4. Own wiring
	// The input keeps focus.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => event.preventDefault();
	// Clears the input, the selection and the highlight, and returns focus to the input.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (clear.press(event)) {
			const input = combobox.elements.input;
			if (isHTMLElement(input)) {
				input.focus();
			}
		}
	};

	// The combobox reads the button: a press on it isn't outside the combobox. It unmounts after
	// its exit animations.
	const attachments = attachmentProps(
		attachRef<HTMLElement>(
			(element) => combobox.elements.setClear(element),
			() => combobox.elements.clear as HTMLElement | null,
		),
		attachPresenceExit(clear.presence),
	);
</script>

<!-- The user's `children`, else an "x". -->
{#snippet content({ state }: { state: ComboboxClearState })}
	{#if children}
		{@render children({
			state,
		})}
	{:else}
		x
	{/if}
{/snippet}

{#if keepMounted || clear.presence.mounted}
	<Part
		tag="button"
		bind:ref
		state={clear.state}
		attrs={comboboxClearStateMapping}
		tabindex={-1}
		{onmousedown}
		{onclick}
		{...attachments}
		user={rest}
		after={button.after}
		body={content}
	/>
{/if}
