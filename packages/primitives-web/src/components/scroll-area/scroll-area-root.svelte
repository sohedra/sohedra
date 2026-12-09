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
		attachPlacedStyle,
		contains,
		CSPContext,
		DISABLE_SCROLLBAR_STYLE,
		elementOf,
		getPointerType,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ScrollAreaRootCssVariables, scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext } from "./scroll-area-context.js";
	import { SCROLL_AREA_CONTENT_STYLE } from "./scroll-area-measure.js";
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
	const csp = CSPContext.current();

	// 3. Shared behaviours
	// The styles that hide the viewport's native scrollbar and stop the overflow variables at the
	// Content, where the scroll area is.
	const styles = attachmentProps(
		attachPlacedStyle(csp, DISABLE_SCROLLBAR_STYLE),
		attachPlacedStyle(csp, SCROLL_AREA_CONTENT_STYLE),
	);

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
	// The server's copies of the styles, until the browser places its own.
	const serverStyles = $derived(
		!BROWSER && !csp.disableStyleElements
			? [DISABLE_SCROLLBAR_STYLE, SCROLL_AREA_CONTENT_STYLE].map((placed) => ({
					attrs: { nonce: csp.nonce, [placed.attribute]: "" },
					css: placed.css,
				}))
			: null,
	);
</script>

<svelte:head>
	{#if serverStyles}{#each serverStyles as serverStyle (serverStyle.css)}<svelte:element
				this={"style"}
				{...serverStyle.attrs}>{serverStyle.css}</svelte:element
			>{/each}{/if}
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
	{...styles}
	user={rest}
/>
