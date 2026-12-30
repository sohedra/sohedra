// SliderDrag through its slider on the fake platform: a press driven by measurements (the
// track and the thumbs as the platform would measure them), the drag, the swap and the commit.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { SliderStore } from "../../../src/components/slider/slider-store.svelte.js";
import type {
	SliderValue,
	SliderPressPosition,
	SliderStoreDeps,
	SliderStoreProps,
} from "../../../src/components/slider/slider-types.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, fakeElement, moveFocus } from "../../kit/kit-fake-platform.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

const event = { type: "event" } as never;

type Props = SliderStoreProps<PlatformTypes>;
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & {
	value: SliderValue | undefined;
};

function setup(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		id: "slider",
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		onValueCommitted: undefined,
		disabled: undefined,
		min: undefined,
		max: undefined,
		step: undefined,
		largeStep: undefined,
		minStepsBetweenValues: undefined,
		orientation: undefined,
		thumbCollisionBehavior: undefined,
		thumbAlignment: undefined,
		name: undefined,
		form: undefined,
		format: undefined,
		locale: "en-US",
		ariaLabelledBy: undefined,
		rtl: false,
		...initial,
	});
	const platform = createFakePlatform({ locale: intlLocale });
	let store!: SliderStore;
	root(() => {
		store = new SliderStore(() => props, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field: NULL_FIELD,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
			platform,
			formEvent: ((e: unknown) => e) as SliderStoreDeps<PlatformTypes>["formEvent"],
		});
	});
	return { props, store, platform };
}

/** A 100px track at the origin and thumbs at the given centers. */
const press = (x: number, thumbs: number[] = []): SliderPressPosition => ({
	point: { x, y: 0 },
	track: {
		rect: { x: 0, y: 0, width: 100, height: 10 },
		startPadding: 0,
		endPadding: 0,
	},
	thumbs: thumbs.map((midpoint) => ({ midpoint, size: 10, disabled: false })),
});

describe("SliderDrag", () => {
	it("drives the closest thumb from a track press, then drags and commits with the last reason", () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();
		const { store } = setup({
			defaultValue: [20, 60],
			onValueChange,
			onValueCommitted,
		});
		const finger = store.drag.start(press(70, [20, 60]))!;
		expect(finger).toEqual({ value: [20, 70], thumbIndex: 1, didSwap: false });
		store.drag.apply(finger, "track-press", event);
		for (const x of [72, 74, 76]) {
			store.drag.move({ point: { x, y: 0 }, track: press(0).track }, event);
		}
		flushSync();
		expect(store.drag.dragging).toBe(true);
		expect(onValueChange).toHaveBeenLastCalledWith(
			[20, 76],
			expect.objectContaining({ reason: "drag", activeThumbIndex: 1 }),
		);
		store.drag.end(event);
		flushSync();
		expect(store.drag.dragging).toBe(false);
		expect(onValueCommitted).toHaveBeenCalledWith([20, 76], {
			reason: "drag",
			event,
		});
	});

	it("follows the grabbed point of a pressed thumb", () => {
		const { store } = setup({ defaultValue: 30 });
		// Grabbed 4px right of its center at 30: the pointer at 34 leaves the value at 30.
		store.drag.pressThumb(0, 4);
		const finger = store.drag.start(press(34, [30]))!;
		expect(finger.value).toBe(30);
		expect(store.drag.pressedOnThumb).toBe(true);
	});

	it("hands the gesture to the neighbour on a swap", () => {
		const { store } = setup({
			defaultValue: [20, 40],
			thumbCollisionBehavior: "swap",
		});
		store.drag.pressThumb(0, 0);
		store.drag.start(press(20, [20, 40]));
		const finger = store.drag.move({ point: { x: 50, y: 0 }, track: press(0).track }, event);
		expect(finger).toEqual({ value: [40, 50], thumbIndex: 1, didSwap: true });
		expect(store.drag.pressedIndex).toBe(1);
	});

	it("doesn't commit a press that changed nothing", () => {
		const onValueCommitted = vi.fn();
		const { store } = setup({ defaultValue: 50, onValueCommitted });
		store.drag.pressThumb(0, 0);
		store.drag.start(press(50, [50]));
		store.drag.end(event);
		expect(onValueCommitted).not.toHaveBeenCalled();
	});

	describe("press", () => {
		const pointer = { kind: "pointer" } as const;

		it("starts a drag at once for a pointer, and jumps the value from the track", () => {
			const { store } = setup({ defaultValue: 30 });
			const result = store.drag.press({ ...press(70, [30]), ...pointer });
			flushSync();
			expect(result).toEqual({
				proposal: { value: 70, thumbIndex: 0, didSwap: false },
				focus: "next-frame",
				jump: true,
			});
			expect(store.drag.dragging).toBe(true);
		});

		it("doesn't jump the value for a pointer press on a thumb, and keeps a focused thumb", () => {
			const { store, platform } = setup({ defaultValue: 30 });
			const thumb = fakeElement("thumb");
			store.thumbs.register(
				thumb,
				{ metadata: null, facts: () => ({}) as never },
				store.thumbs.createOwner(),
			);
			moveFocus(platform, thumb);
			platform.scheduler.runMicrotasks();
			store.drag.pressThumb(0, 2);
			const result = store.drag.press({ ...press(40, [30]), kind: "pointer" });
			expect(result).toMatchObject({ focus: "keep", jump: false });
			expect(store.drag.dragging).toBe(true);
		});

		it("waits for the drag threshold on touch, focuses at once and always jumps", () => {
			const { store } = setup({ defaultValue: 30 });
			store.drag.pressThumb(0, 0);
			const result = store.drag.press({
				...press(40, [30]),
				kind: "touch",
			});
			expect(result).toMatchObject({ focus: "now", jump: true });
			expect(store.drag.dragging).toBe(false);
		});

		it("counts moves from the press: the third makes it a drag", () => {
			const { store } = setup({ defaultValue: 30 });
			store.drag.press({
				...press(40, [30]),
				kind: "touch",
			});
			const move = (x: number) =>
				store.drag.move({ point: { x, y: 0 }, track: press(0).track }, event);
			move(41);
			move(42);
			expect(store.drag.dragging).toBe(false);
			move(43);
			expect(store.drag.dragging).toBe(true);
		});

		it("forgets a press that stops without its release", () => {
			const { store } = setup({ defaultValue: 30 });
			store.drag.pressThumb(0, 5);
			store.drag.press({ ...press(40, [30]), ...pointer });
			expect(store.drag.dragging).toBe(true);
			store.drag.stop();
			expect(store.drag.dragging).toBe(false);
			expect(store.drag.pressedIndex).toBe(-1);
			expect(store.drag.pressedOnThumb).toBe(false);
		});

		it("does nothing when no thumb can move", () => {
			const { store } = setup({ defaultValue: 30 });
			expect(store.drag.press({ ...press(40, []), ...pointer })).toBeNull();
			expect(store.drag.dragging).toBe(false);
		});
	});
});
