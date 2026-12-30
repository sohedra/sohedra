<!--
  @component
  The container for menus. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent } from "@opentui/core";
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MenubarStore } from "@sohedra/primitives-core/menubar";

	import { moveRovingFocus } from "../../foundation/composite/index.js";
	import {
		attachmentProps,
		DirectionContext,
		flexDirectionOf,
		type OpenTUITypes,
		Part,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { MenubarContext, MenubarKeyRelayContext } from "./menubar-context.js";
	import type { MenubarProps } from "./menubar-types.js";

	// 1. Props
	let {
		modal,
		disabled,
		orientation,
		loopFocus,
		id,
		ref = $bindable(null),
		...rest
	}: MenubarProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = DirectionContext.current();
	const { scheduler, order } = usePlatform();
	const menubar = new MenubarStore<OpenTUITypes>(
		() => ({
			id: partId(id, sohedraId(uid)),
			modal,
			disabled,
			orientation,
			loopFocus,
			rtl: direction.direction === "rtl",
		}),
		{ scheduler, order },
	);
	menubar.connect();
	MenubarContext.set(menubar);
	// The menus inside share the menubar's popup tree, as children of its node.
	PopupTreeContext.set(menubar.tree);
	PopupNodeContext.set(sohedraId(uid, "node"));
	// The triggers move focus between themselves; the menus hand over the keys they leave.
	MenubarKeyRelayContext.set((event) => {
		// Boundary: what a menu hands over is always a key.
		moveRovingFocus(menubar.roving, event as KeyEvent);
	});

	// 4. Own wiring
	// The menubar's box, which a modal menu's backdrop leaves out.
	const attachment = attachmentProps((element) => {
		menubar.setContentElement(element);
		return () => menubar.setContentElement(null);
	});
</script>

<Part
	bind:ref
	state={menubar.state}
	id={menubar.rootId}
	flexDirection={flexDirectionOf(menubar.orientation, direction.direction === "rtl")}
	{...attachment}
	user={rest}
/>
