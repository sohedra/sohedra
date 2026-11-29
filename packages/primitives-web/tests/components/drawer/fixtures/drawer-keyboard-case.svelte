<!--
  DrawerVirtualKeyboardProvider.test.tsx's trees: an open drawer (`open` a prop; `modal` defaults
  to false, `onOpenChange` goes to the Root) whose Popup ("popup", `popupStyle`) holds, by
  `content`:
  - "scroll": a 420px Drawer.Content scroll container (`padding-bottom: 20px`, `paddingBottom`
    overrides it) with 900px of filler and a text input after it, and a button below;
  - "input": an input of `inputType` (`disabled` disables it);
  - "editable": a contentEditable element;
  - "nested": an input and an open nested drawer;
  - "redirect": an input and a button (`other`);
  - "small-scroll": an input in a scroll container with `padding-bottom: 10px`;
  - "body": the `body` snippet; "content-body": the `body` snippet in a Drawer.Content "scroll"
    with `contentStyle`, then the `after` snippet;
  - "autofocus": an input with `autofocus`;
  - "direct": fixtures/direct-keyboard-target.svelte and a Drawer.Close.
  `outsideInput` renders an input before the drawer. `container` is the Portal's container.
  `provider: false` leaves out Drawer.VirtualKeyboardProvider.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type { DrawerRootChangeEventDetails } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	import DirectKeyboardTarget from "./drawer-direct-keyboard-target.svelte";

	let {
		open = true,
		modal = false,
		onOpenChange,
		content = "scroll",
		provider = true,
		inputType = "text",
		disabled = false,
		paddingBottom = "20px",
		initialFocus,
		outsideInput = false,
		body,
		after,
		contentStyle,
		popupStyle,
		container,
	}: {
		open?: boolean;
		modal?: boolean;
		onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
		content?:
			| "scroll"
			| "input"
			| "editable"
			| "nested"
			| "redirect"
			| "small-scroll"
			| "body"
			| "content-body"
			| "autofocus"
			| "direct";
		outsideInput?: boolean;
		provider?: boolean;
		inputType?: string;
		disabled?: boolean;
		paddingBottom?: string;
		initialFocus?: boolean;
		body?: Snippet;
		after?: Snippet;
		contentStyle?: string;
		popupStyle?: string;
		container?: ShadowRoot;
	} = $props();
</script>

{#snippet portal()}
	<Drawer.Portal {container}>
		<Drawer.Backdrop data-testid="backdrop" />
		<Drawer.Viewport data-testid="viewport">
			<Drawer.Popup data-testid="popup" style={popupStyle} {initialFocus}>
				{#if content === "scroll"}
					<Drawer.Content
						data-testid="scroll"
						style="height: 420px; overflow-y: auto; overflow-anchor: auto; padding-bottom: {paddingBottom}"
					>
						<div style="height: 900px"></div>
						<input data-testid="input" type="text" />
						<button data-testid="item" type="button">Item</button>
					</Drawer.Content>
				{:else if content === "input"}
					<input data-testid="input" type={inputType} {disabled} />
				{:else if content === "editable"}
					<div data-testid="input" contenteditable="true">
						<span data-testid="inner">Text</span>
					</div>
				{:else if content === "redirect"}
					<input data-testid="input" type="text" />
					<button data-testid="other" type="button">Other</button>
				{:else if content === "small-scroll"}
					<div data-testid="scroll" style="overflow-y: auto; padding-bottom: 10px">
						<input data-testid="input" type="text" />
					</div>
				{:else if content === "body"}
					{@render body?.()}
				{:else if content === "content-body"}
					<Drawer.Content data-testid="scroll" style={contentStyle}
						>{@render body?.()}</Drawer.Content
					>
					{@render after?.()}
				{:else if content === "autofocus"}
					<!-- svelte-ignore a11y_autofocus -->
					<input autofocus data-testid="input" type="text" />
				{:else if content === "direct"}
					<DirectKeyboardTarget />
					<Drawer.Close>Close</Drawer.Close>
				{:else}
					<input data-testid="input" type="text" />
					<Drawer.Root open modal={false}>
						<Drawer.Portal>
							<Drawer.Viewport><Drawer.Popup>Nested</Drawer.Popup></Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				{/if}
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
{/snippet}

{#if outsideInput}<input data-testid="outside" type="text" />{/if}
<Drawer.Root {open} {modal} {onOpenChange}>
	{#if provider}
		<Drawer.VirtualKeyboardProvider>{@render portal()}</Drawer.VirtualKeyboardProvider>
	{:else}
		{@render portal()}
	{/if}
</Drawer.Root>
