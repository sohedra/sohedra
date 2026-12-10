// TabsStore: the automatic selection of an uncontrolled root (announced once, falling back off a
// disabled or missing tab), a controlled root keeping its value, a user selection carrying its
// direction and being cancelable, and the panel registrations.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { TabsStore, type TabsStoreProps } from "../../../src/components/tabs/tabs-store.svelte.js";
import type { TabsTabMetadata, TabsTabValue } from "../../../src/components/tabs/tabs-types.js";
import { bound, createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

type Props = TabsStoreProps<FakeTypes>;
/** The props the store reads, and the `value` binding, in one writable object. */
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & {
	value: TabsTabValue;
};

/** A tab as the store's placement reads it: where it sits along the list. */
interface Tab {
	readonly name: string;
	readonly left: number;
}

function setup(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		orientation: undefined,
		...initial,
	});
	const source = $state({
		items: [] as { element: Tab; registration: { metadata: TabsTabMetadata | null } }[],
	});
	const automaticEvent = { type: "sohedra" };
	const platform = createFakePlatform();
	let store!: TabsStore<FakeTypes>;
	effectRoot(() => {
		store = new TabsStore<FakeTypes>(() => props, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			placement: (tab) => ({ left: (tab as Tab).left, top: 0 }),
			changeEvent: () => automaticEvent as never,
			order: platform.order,
		});
		store.connect();
		store.attachTabs({
			get entries() {
				return source.items as never;
			},
		});
	});
	const setTabs = (tabs: Array<{ value: unknown; disabled?: boolean }>) => {
		source.items = tabs.map((tab, index) => ({
			element: { name: String(tab.value), left: index * 100 },
			registration: {
				metadata: { value: tab.value, disabled: tab.disabled ?? false, id: `tab-${index}` },
			},
		}));
		flushSync();
	};
	flushSync();
	return { props, store, setTabs, automaticEvent };
}

const reasons = (spy: ReturnType<typeof vi.fn>) =>
	spy.mock.calls.map(([value, details]) => [value, details.reason]);

describe("TabsStore", () => {
	describe("automatic selection", () => {
		it("announces an implicit initial selection once its tab registers", () => {
			const onValueChange = vi.fn();
			const { store, setTabs, automaticEvent } = setup({ onValueChange });
			expect(store.value).toBe(0);
			setTabs([{ value: 0 }, { value: 1 }]);
			expect(reasons(onValueChange)).toEqual([[0, "initial"]]);
			expect(onValueChange.mock.calls[0]![1].event).toBe(automaticEvent);
			expect(onValueChange.mock.calls[0]![1].activationDirection).toBe("none");
		});

		it("falls back to the first enabled tab, as initial, then disabled, then missing", () => {
			const onValueChange = vi.fn();
			const { store, setTabs } = setup({ onValueChange });
			setTabs([{ value: 0, disabled: true }, { value: 1 }, { value: 2 }]);
			expect(store.value).toBe(1);
			setTabs([{ value: 0, disabled: true }, { value: 1, disabled: true }, { value: 2 }]);
			expect(store.value).toBe(2);
			setTabs([{ value: 0 }, { value: 1 }]);
			expect(store.value).toBe(0);
			setTabs([]);
			expect(store.value).toBe(null);
			expect(reasons(onValueChange)).toEqual([
				[1, "initial"],
				[2, "disabled"],
				[0, "missing"],
				[null, "missing"],
			]);
		});

		it("honors an explicit disabled defaultValue until it was valid once", () => {
			const { store, setTabs } = setup({ defaultValue: 0 });
			setTabs([{ value: 0, disabled: true }, { value: 1 }]);
			expect(store.value).toBe(0);
			setTabs([{ value: 0 }, { value: 1 }]);
			setTabs([{ value: 0, disabled: true }, { value: 1 }]);
			expect(store.value).toBe(1);
		});

		it("keeps a controlled value on a disabled or missing tab", () => {
			const onValueChange = vi.fn();
			const { store, setTabs } = setup({ value: 5, onValueChange });
			setTabs([{ value: 0 }, { value: 1 }]);
			expect(store.value).toBe(5);
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	describe("user selection", () => {
		it("gives a user selection its direction and lets onValueChange cancel it", () => {
			const onValueChange = vi.fn();
			const { store, setTabs } = setup({ defaultValue: 0, onValueChange });
			setTabs([{ value: 0 }, { value: 1 }, { value: 2 }]);

			const details = createChangeEventDetails(REASONS.none, {} as never, undefined, {
				activationDirection: "none" as const,
			});
			expect(store.select(2, details as never)).toBe(true);
			expect(details.activationDirection).toBe("right");
			flushSync();
			expect(store.tabActivationDirection).toBe("right");

			onValueChange.mockImplementation((_value: unknown, d: { cancel(): void }) => d.cancel());
			expect(store.select(1, details as never)).toBe(false);
			expect(store.value).toBe(2);
		});
	});

	describe("tabs and panels", () => {
		it("links tabs and panels by value, the last panel owning a shared value", () => {
			const { store, setTabs } = setup({ defaultValue: "a" });
			setTabs([{ value: "a" }, { value: "b" }]);
			expect(store.tabIdFor("b")).toBe("tab-1");

			const releaseFirst = store.registerPanel("b", "panel-1");
			store.registerPanel("b", "panel-2");
			expect(store.panelIdFor("b")).toBe("panel-2");
			releaseFirst();
			expect(store.panelIdFor("b")).toBe("panel-2");
		});
	});
});
