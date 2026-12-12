<!--
  @component
  An individual interactive tab that toggles the corresponding panel. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
	import type { OpenTUIElement } from "@sohedra/opentui/elements";
	import {
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";
	import { TabsTabStore } from "@sohedra/primitives-core/tabs";

	import { usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
	import { TabsListContext } from "./tabs-context.js";
	import type { TabsRootChangeEventDetails, TabsTabProps } from "./tabs-types.js";

	// 1. Props
	let { value, disabled, children, ...rest }: TabsTabProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Tab");
	const tab = new TabsTabStore<OpenTUITypes>(() => ({ value, disabled, id: sohedraId(uid) }), {
		list,
		focus: usePlatform().focus.record,
	});
	tab.connect();

	// 4. Own wiring
	const details = (event: KeyEvent | MouseEvent | undefined): TabsRootChangeEventDetails =>
		createChangeEventDetails<typeof REASONS.none, { activationDirection: "none" }, OpenTUITypes>(
			REASONS.none,
			event,
			undefined,
			{ activationDirection: "none" },
		);

	// Keys reach only the focused renderable, so each tab moves the list's tab stop itself.
	function onKeyDown(key: KeyEvent) {
		tab.keyDown();
		const pressKey = readPressKey(key);
		if (pressKey && pressesOnKey(pressKey, "whole", { native: false, composite: true })) {
			tab.click(details(key));
			return;
		}
		const move = readMove(key);
		const index = move && list.roving.move(move, { textInput: null });
		if (index == null) return;
		key.preventDefault();
		list.roving.collection.elementAt(index)?.focus();
	}

	// A press counts as a click only if it ends on the tab it began on; leaving the tab ends it.
	let pressed = false;

	function onMouseDown(event: MouseEvent) {
		pressed = tab.pressStarted(event.button);
	}

	function onMouseUp(event: MouseEvent) {
		if (pressed && event.button === 0) tab.click(details(event));
		onMouseOut();
	}

	function onMouseOut() {
		pressed = false;
		tab.pressEnded();
	}

	function attach(node: OpenTUIElement) {
		// The tab stays registered while attached, again whenever its metadata changes.
		$effect(() =>
			tab.entry.register(node, () => ({
				// Boundary: a tab is a box, whose renderable says whether it is shown.
				hidden: (node.renderable as Renderable | null)?.visible === false,
				disabled: tab.disabled,
				nativelyDisabled: false,
				label: undefined,
				active: tab.active,
			})),
		);
		// Focus that lands on the tab, by a key or a click, takes the list's tab stop.
		// Boundary: an attached box has its renderable.
		const renderable = node.renderable as Renderable;
		const onFocused = () => {
			list.roving.highlight(tab.entry.index);
			tab.focus(details(undefined));
		};
		renderable.on("focused", onFocused);
		return () => renderable.off("focused", onFocused);
	}
</script>

<box {...rest} focusable={true} {onKeyDown} {onMouseDown} {onMouseUp} {onMouseOut} {@attach attach}
	>{@render children?.({ state: tab.state })}</box
>
