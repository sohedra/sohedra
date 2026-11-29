<!--
  @component
  An interactive area where the user can click and drag to change the field value. Renders a
  `<span>` element.
-->
<script module lang="ts">
	const SCRUB_AREA_STYLE = "touch-action: none; -webkit-user-select: none; user-select: none";
</script>

<script lang="ts">
	import { Timeout } from "@sohedra/primitives-core/foundation/kernel";
	import {
		NumberFieldScrubAreaStore,
		wrapCursorCoordinate,
	} from "@sohedra/primitives-core/number-field";
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";
	import { on } from "svelte/events";

	import {
		getTarget,
		ownerDocument,
		ownerWindow,
		Part,
		userAgent,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext, NumberFieldScrubAreaContext } from "./number-field-context.js";
	import { focusInputAtEnd } from "./number-field-input-focus.js";
	import { getViewportRect, placeCursor } from "./number-field-scrub-area-viewport.js";
	import type { NumberFieldScrubAreaProps } from "./number-field-types.js";

	// 1. Props
	let {
		direction,
		pixelSensitivity,
		teleportDistance,
		ref = $bindable(null),
		...rest
	}: NumberFieldScrubAreaProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.ScrubArea");
	const scrub = new NumberFieldScrubAreaStore<WebTypes>(() => ({ direction, pixelSensitivity }), {
		root: numberField,
	});
	NumberFieldScrubAreaContext.set(scrub);

	// 4. Own wiring
	// A press locks the pointer (outside WebKit and touch), the window's pointer moves step the value
	// and move the virtual cursor, and the release commits. A press that didn't move clicks where it
	// started. The cursor's position changes on every move: the element's style, never state.
	let area: HTMLElement | null = null;
	let pressTarget: EventTarget | null = null;
	let nativeClickReceived = false;
	let cursorX = 0;
	let cursorY = 0;
	const exitPointerLockTimeout = new Timeout(webScheduler);
	const syntheticClickTimeout = new Timeout(webScheduler);

	function cursorElement(): HTMLElement | null {
		return untrack(() => scrub.cursor) as HTMLElement | null;
	}

	/** Renders the scrubbing state now, then centers the cursor on the pointer. */
	function showCursorAt(clientX: number, clientY: number) {
		flushSync();
		const cursor = cursorElement();
		if (!cursor) {
			return;
		}
		cursorX = clientX - cursor.offsetWidth / 2;
		cursorY = clientY - cursor.offsetHeight / 2;
		placeCursor(cursor, cursorX, cursorY);
	}

	function moveCursor(movementX: number, movementY: number) {
		const cursor = cursorElement();
		if (!cursor || !area) {
			return;
		}
		const rect = getViewportRect(
			untrack(() => teleportDistance),
			area,
		);
		const halfWidth = cursor.offsetWidth / 2;
		const halfHeight = cursor.offsetHeight / 2;
		cursorX = wrapCursorCoordinate(
			Math.round(cursorX + movementX),
			halfWidth,
			rect.left,
			rect.right,
		);
		cursorY = wrapCursorCoordinate(
			Math.round(cursorY + movementY),
			halfHeight,
			rect.top,
			rect.bottom,
		);
		placeCursor(cursor, cursorX, cursorY);
	}

	function exitPointerLock() {
		try {
			ownerDocument(area).exitPointerLock();
		} catch {
			// Nothing was locked.
		}
	}

	const onclickcapture: MouseEventHandler<HTMLElement> = () => {
		nativeClickReceived = true;
	};

	const onpointerdown: PointerEventHandler<HTMLElement> = async (event) => {
		if (event.defaultPrevented || event.button || !numberField.interactive) {
			return;
		}
		const isTouch = event.pointerType === "touch";
		if (event.pointerType === "mouse") {
			event.preventDefault();
			focusInputAtEnd(untrack(() => numberField.input) as HTMLElement | null);
		}
		scrub.start(isTouch);
		nativeClickReceived = false;
		syntheticClickTimeout.clear();
		pressTarget = getTarget(event);
		showCursorAt(event.clientX, event.clientY);

		// WebKit shifts the layout with its pointer-lock message, so it doesn't lock.
		if (isTouch || userAgent.engine.webkit) {
			return;
		}
		try {
			await ownerDocument(area).body.requestPointerLock();
			scrub.pointerLockResolved(false);
		} catch {
			scrub.pointerLockResolved(true);
		} finally {
			// The cursor shows or hides with the answer.
			if (scrub.pressed) {
				showCursorAt(event.clientX, event.clientY);
			}
		}
	};

	function release(event: PointerEvent) {
		exitPointerLock();
		const didMove = scrub.end(event);
		flushSync();
		// A press that didn't move is a click. While the pointer is locked the browser clicks the
		// lock element instead; without a lock the native click arrives after `pointerup` in the
		// same task, so a synthetic one follows only if it didn't.
		const target = pressTarget;
		pressTarget = null;
		const input = untrack(() => numberField.input) as HTMLElement | null;
		if (didMove || target == null || !input) {
			return;
		}
		const MouseEventConstructor = ownerWindow(input).MouseEvent;
		syntheticClickTimeout.start(0, () => {
			if (!nativeClickReceived) {
				target.dispatchEvent(
					new MouseEventConstructor("click", { bubbles: true, cancelable: true }),
				);
			}
		});
	}

	/** The area's window listeners while scrubbing, touch scroll blocking, and unmount cleanup. */
	const attachArea: Attachment<HTMLElement> = (element) => {
		area = element;

		// Listens to the window only while scrubbing, so unrelated releases don't commit.
		$effect(() => {
			if (!scrub.scrubbing || numberField.disabled || numberField.readOnly || !numberField.input) {
				return;
			}
			const win = ownerWindow(element);
			const offUp = on(
				win,
				"pointerup",
				(event) => {
					// Firefox doesn't release a lock taken by a soft click without a short delay.
					if (userAgent.engine.gecko) {
						exitPointerLockTimeout.start(20, () => release(event));
					} else {
						release(event);
					}
				},
				{ capture: true },
			);
			const offMove = on(
				win,
				"pointermove",
				(event) => {
					// A press is down only while the store says so.
					if (!scrub.pressed) {
						return;
					}
					// No text selection while scrubbing.
					event.preventDefault();
					moveCursor(event.movementX, event.movementY);
					scrub.move(
						event.movementX,
						event.movementY,
						{ altKey: event.altKey, shiftKey: event.shiftKey },
						event,
					);
				},
				{ capture: true },
			);
			return () => {
				exitPointerLockTimeout.clear();
				offUp();
				offMove();
			};
		});

		// A single touch scrubs instead of scrolling; pinch-zoom stays the browser's.
		$effect(() => {
			if (numberField.disabled || numberField.readOnly) {
				return;
			}
			return on(
				element,
				"touchstart",
				(event) => {
					if (event.touches.length === 1) {
						event.preventDefault();
					}
				},
				{ passive: false },
			);
		});

		return () => {
			// Unmounted mid-scrub: no release will come, so stop without a commit.
			if (scrub.abort()) {
				exitPointerLock();
			}
			syntheticClickTimeout.clear();
			if (area === element) {
				area = null;
			}
		};
	};
</script>

<Part
	tag="span"
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	role="presentation"
	style={SCRUB_AREA_STYLE}
	{onclickcapture}
	{onpointerdown}
	{@attach attachArea}
	user={rest}
/>
