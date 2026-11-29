<!--
	@component
	A wrapper for the app content that is indented while a drawer within the provider is open, and
	follows the frontmost drawer's swipe. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { DrawerIndentState } from "@sohedra/primitives-core/drawer";

	/** The state of an Indent outside any Drawer.Provider: never active. */
	const INACTIVE: DrawerIndentState = { active: false };
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import {
		DrawerBackdropCssVariables,
		DrawerPopupCssVariables,
		drawerIndentStateMapping,
	} from "./drawer-attributes.js";
	import { DrawerProviderContext } from "./drawer-context.js";
	import type { DrawerIndentProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerIndentProps = $props();

	// 2. Store and context
	const provider = DrawerProviderContext.getOr(null);

	// 4. Own wiring

	// The swiped drawer's progress and height, written onto the element every frame of a swipe
	// (`--drawer-swipe-progress`, `--drawer-height`) from the provider's frame channel.
	function attachVisualState(element: HTMLElement) {
		if (!provider) {
			return;
		}
		const sync = () => {
			const { swipeProgress, frontmostHeight } = provider.visualState.value;
			element.style.setProperty(
				DrawerBackdropCssVariables.swipeProgress,
				swipeProgress <= 0 ? "0" : `${swipeProgress}`,
			);
			if (frontmostHeight <= 0) {
				element.style.removeProperty(DrawerPopupCssVariables.height);
			} else {
				element.style.setProperty(DrawerPopupCssVariables.height, `${frontmostHeight}px`);
			}
		};
		sync();
		const unsubscribe = provider.visualState.subscribe(sync);
		return () => {
			unsubscribe();
			element.style.setProperty(DrawerBackdropCssVariables.swipeProgress, "0");
			element.style.removeProperty(DrawerPopupCssVariables.height);
		};
	}
</script>

<Part
	tag="div"
	bind:ref
	state={provider?.indentState ?? INACTIVE}
	attrs={drawerIndentStateMapping}
	style={`${DrawerBackdropCssVariables.swipeProgress}: 0`}
	{@attach attachVisualState}
	user={rest}
/>
