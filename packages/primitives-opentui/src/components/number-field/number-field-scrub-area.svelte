<!--
  @component
  An interactive area where the user can press and drag to change the field value. Renders a `<box>`
  element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { NumberFieldScrubAreaStore } from "@sohedra/primitives-core/number-field";
	import { useRenderer } from "@sohedra/svelte-opentui";

	import {
		captureMouse,
		isPressPrevented,
		modifiersOf,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import type { NumberFieldScrubAreaProps } from "./number-field-types.js";

	// 1. Props
	let {
		direction,
		pixelSensitivity,
		ref = $bindable(null),
		...rest
	}: NumberFieldScrubAreaProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.ScrubArea");
	const scrub = new NumberFieldScrubAreaStore<OpenTUITypes>(
		() => ({ direction, pixelSensitivity: pixelSensitivity ?? 1 }),
		{ root: numberField },
	);

	// 4. Own wiring
	let last = { x: 0, y: 0 };
	const platform = usePlatform();
	const renderer = useRenderer();
	function onMouseDown(event: MouseEvent) {
		if (event.button !== 0 || isPressPrevented(event) || !scrub.start(false)) return;
		event.preventDefault();
		captureMouse(renderer, event);
		last = { x: event.x, y: event.y };
		if (numberField.input) {
			platform.focus.focus(numberField.input);
		}
	}
	function onMouseDrag(event: MouseEvent) {
		scrub.move(event.x - last.x, event.y - last.y, modifiersOf(event), event);
		last = { x: event.x, y: event.y };
	}
	function onMouseUp(event: MouseEvent) {
		if (scrub.pressed) {
			scrub.end(event);
		}
	}
	// A scrub ends without a commit when the field is disabled or read-only.
	watch(
		() => numberField.interactive,
		(interactive) => {
			if (!interactive) {
				scrub.abort();
			}
		},
	);
	// An area that goes mid-scrub stops without a commit: no release will come.
	$effect(() => () => void scrub.abort());
</script>

<Part bind:ref state={numberField.state} {onMouseDown} {onMouseDrag} {onMouseUp} user={rest} />
