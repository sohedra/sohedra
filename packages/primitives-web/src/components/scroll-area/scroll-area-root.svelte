<!--
  @component
  Groups all parts of the scroll area. Renders a `<div>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { ScrollAreaStore } from "@sohedra/primitives-core/scroll-area";
	import { BROWSER } from "esm-env";
	import type { PointerEventHandler } from "svelte/elements";

	import {
		attachmentProps,
		contains,
		CspContext,
		DEFAULT_CSP,
		elementOf,
		getPointerType,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import {
		attachDisableScrollbarStyle,
		DISABLE_SCROLLBAR_ATTRIBUTE,
		DISABLE_SCROLLBAR_CSS,
	} from "../../foundation/list/index.js";
	import { ScrollAreaRootCssVariables, scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext } from "./scroll-area-context.js";
	import type { ScrollAreaRootProps } from "./scroll-area-types.js";

	// 1. Props
	let { overflowEdgeThreshold, ref = $bindable(null), ...rest }: ScrollAreaRootProps = $props();
	const uid = $props.id();

	// 2. Store and context
	const scrollArea = new ScrollAreaStore<WebTypes>(() => ({ overflowEdgeThreshold }), {
		rootId: sohedraId(uid),
		platform: webPlatform,
	});
	scrollArea.connect();
	ScrollAreaRootContext.set(scrollArea);
	const csp = CspContext.getOr(DEFAULT_CSP);

	// 3. Shared behaviours
	// The style that hides the viewport's native scrollbar, where the scroll area is.
	const scrollbarStyle = attachmentProps(attachDisableScrollbarStyle(csp));

	// 4. Own wiring
	const onpointermove: PointerEventHandler<HTMLElement> = (event) => {
		scrollArea.pointerMoved(
			getPointerType(event),
			contains(event.currentTarget, elementOf(event.target)),
		);
	};
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		scrollArea.pointerPressed(getPointerType(event));
	};
	const style = $derived(
		`position: relative; ${ScrollAreaRootCssVariables.scrollAreaCornerHeight}: ${scrollArea.cornerSize.height}px; ${ScrollAreaRootCssVariables.scrollAreaCornerWidth}: ${scrollArea.cornerSize.width}px`,
	);
	// The server's copy of the scrollbar style, until the browser places its own.
	const serverStyle = $derived(
		!BROWSER && !csp.disableStyleElements
			? { nonce: csp.nonce, [DISABLE_SCROLLBAR_ATTRIBUTE]: "" }
			: null,
	);
</script>

<svelte:head>
	{#if serverStyle}<svelte:element this={"style"} {...serverStyle}
			>{DISABLE_SCROLLBAR_CSS}</svelte:element
		>{/if}
</svelte:head>
<Part
	tag="div"
	bind:ref
	state={scrollArea.state}
	attrs={scrollAreaStateMapping}
	role="presentation"
	onpointerenter={onpointermove}
	{onpointermove}
	{onpointerdown}
	onpointerleave={scrollArea.pointerLeft}
	{style}
	{...scrollbarStyle}
	user={rest}
/>
