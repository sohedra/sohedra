<!--
  @component
  The container for menus. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MenubarStore } from "@sohedra/primitives-core/menubar";

	import { useRovingFocusRoot } from "../../foundation/composite/index.js";
	import {
		attachmentProps,
		attachRef,
		DirectionContext,
		mergePropsN,
		Part,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { menubarStateMapping } from "./menubar-attributes.js";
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
	const menubar = new MenubarStore<WebTypes>(
		() => ({
			id: partId(id, sohedraId(uid)),
			modal,
			disabled,
			orientation,
			loopFocus,
			rtl: direction.direction === "rtl",
		}),
		{
			scheduler: webPlatform.scheduler,
			order: webPlatform.order,
		},
	);
	menubar.connect();
	MenubarContext.set(menubar);
	// The menus inside share the menubar's popup tree, as children of its node.
	PopupTreeContext.set(menubar.tree);
	PopupNodeContext.set(sohedraId(uid, "node"));

	// 3. Shared behaviours
	// The arrow keys, Home and End move the roving tab stop between the triggers; the menus'
	// popups, portalled out of the menubar, hand over the keys they leave.
	const roving = useRovingFocusRoot(menubar.roving);
	MenubarKeyRelayContext.set((event) => {
		const onkeydown = roving.props.onkeydown;
		if (typeof onkeydown === "function") {
			onkeydown(event);
		}
	});

	// 4. Own wiring
	// The menubar element, which a modal menu's backdrop cuts out.
	const content = attachmentProps(
		attachRef<HTMLElement>(
			(element) => menubar.setContentElement(element),
			() => menubar.contentElement as HTMLElement | null,
		),
	);
	const own = $derived(mergePropsN([roving.props, content]));
</script>

<Part
	tag="div"
	bind:ref
	state={menubar.state}
	attrs={menubarStateMapping}
	{...own}
	role="menubar"
	id={menubar.rootId}
	aria-orientation={menubar.orientation}
	user={rest}
/>
