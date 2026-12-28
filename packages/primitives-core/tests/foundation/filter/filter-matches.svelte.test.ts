// FilterMatches: which items of a filterable list the query keeps. Items render until matched once,
// a filtered-out item keeps the text it rendered, a group hides once the query leaves none of its
// items, and the highlight moves with the results: dropped, or the first match with autoHighlight.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	type FilterItemFacts,
	FilterMatches,
	type FilterMatchesProps,
} from "../../../src/foundation/filter/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

/** An item whose text the test sets; `undefined` while it renders none. */
function item(text: string, group: object | null = null) {
	const state = $state({ text: text as string | undefined });
	const facts: FilterItemFacts = { text: () => state.text, group };
	return { facts, state };
}

/** Matches over a list whose highlight and rendered items the test holds, connected. */
/** The props as the test changes them. */
type Props = {
	-readonly [K in keyof FilterMatchesProps]: FilterMatchesProps[K];
};

function setup(initial: Partial<Props> = {}) {
	const props = $state<Props>({
		open: true,
		query: "",
		filter: undefined,
		autoHighlight: false,
		locale: "en-US",
		...initial,
	});
	// The elements stay raw: a deep proxy would give the same element a new identity per array.
	let elements = $state.raw<readonly unknown[]>([]);
	const state = $state({ mounted: true, activeIndex: null as number | null });
	const list = {
		get mounted() {
			return state.mounted;
		},
		set mounted(value: boolean) {
			state.mounted = value;
		},
		get activeIndex() {
			return state.activeIndex;
		},
		set activeIndex(value: number | null) {
			state.activeIndex = value;
		},
		get elements() {
			return elements;
		},
		set elements(value: readonly unknown[]) {
			elements = value;
		},
	};
	const matches = new FilterMatches(() => props, {
		list: {
			get mounted() {
				return list.mounted;
			},
			get activeIndex() {
				return list.activeIndex;
			},
			get elements() {
				return list.elements;
			},
			setActiveIndex: (index) => {
				list.activeIndex = index;
			},
		},
		locale: intlLocale,
	});
	root(() => matches.connect());
	flushSync();
	/** Joins `items` as they mount; returns their leaves. */
	const join = (...items: { facts: FilterItemFacts }[]) => {
		const leaves = items.map(({ facts }) => matches.join(facts));
		flushSync();
		return leaves;
	};
	return { matches, props, list, join };
}

describe("FilterMatches", () => {
	it("keeps the items whose text contains the query, ignoring case and accents", () => {
		const { matches, props, join } = setup();
		const france = item("France");
		const japan = item("Japan");
		join(france, japan);
		expect(matches.isVisible(france.facts)).toBe(true);

		props.query = " FRÂN ";
		flushSync();

		expect(matches.query).toBe("FRÂN");
		expect(matches.isVisible(france.facts)).toBe(true);
		expect(matches.isVisible(japan.facts)).toBe(false);
		expect(matches.empty).toBe(false);
	});

	it("is empty once nothing matches, and without a query only while no item joined", () => {
		const { matches, props, join } = setup();
		expect(matches.empty).toBe(true);
		const [leave] = join(item("France"));
		expect(matches.empty).toBe(false);

		props.query = "zz";
		flushSync();
		expect(matches.empty).toBe(true);

		props.query = "";
		flushSync();
		leave?.();
		flushSync();
		expect(matches.empty).toBe(true);
	});

	it("is empty again once the last item leaves", () => {
		const { matches, join } = setup();
		const leaves = join(item("a"), item("b"));
		expect(matches.empty).toBe(false);

		for (const leave of leaves) {
			leave?.();
		}
		flushSync();

		expect(matches.empty).toBe(true);
	});

	it("matches again when an item's text changes, hidden or shown", () => {
		const { matches, props, join } = setup({ query: "rename" });
		const archive = item("Archive");
		const rename = item("Rename");
		join(archive, rename);
		expect(matches.isVisible(archive.facts)).toBe(false);

		archive.state.text = "Rename all";
		flushSync();
		expect(matches.isVisible(archive.facts)).toBe(true);

		rename.state.text = "Delete";
		flushSync();
		expect(matches.isVisible(rename.facts)).toBe(false);
		expect(props.query).toBe("rename");
	});

	it("matches a filtered-out item by the text it rendered last", () => {
		const { matches, props, join } = setup();
		const japan = item("Japan");
		join(japan);
		props.query = "fr";
		flushSync();
		expect(matches.isVisible(japan.facts)).toBe(false);

		// Hidden, the item renders no text; the query that matches its last text brings it back.
		japan.state.text = undefined;
		props.query = "ja";
		flushSync();

		expect(matches.isVisible(japan.facts)).toBe(true);
	});

	it("shows an item that joins under a query until its text was matched", () => {
		const { matches, props, join } = setup({ query: "fr" });
		join(item("France"));
		const late = item("Japan");
		expect(matches.isVisible(late.facts)).toBe(true);

		join(late);

		expect(matches.isVisible(late.facts)).toBe(false);
		expect(props.query).toBe("fr");
	});

	it("uses the app's match, and none with `filter: null`", () => {
		const { matches, props, join } = setup({
			filter: (text, query) => text.endsWith(query),
		});
		const france = item("France");
		join(france);
		props.query = "ce";
		flushSync();
		expect(matches.isVisible(france.facts)).toBe(true);
		props.query = "fr";
		flushSync();
		expect(matches.isVisible(france.facts)).toBe(false);

		props.filter = null;
		flushSync();

		expect(matches.isVisible(france.facts)).toBe(true);
	});

	it("hides a group once the query leaves none of its items", () => {
		const { matches, props, join } = setup();
		const europe = {};
		const asia = {};
		join(item("France", europe), item("Japan", asia));
		expect(matches.isGroupHidden(asia)).toBe(false);

		props.query = "fr";
		flushSync();

		expect(matches.isGroupHidden(europe)).toBe(false);
		expect(matches.isGroupHidden(asia)).toBe(true);
		expect(matches.isGroupHidden({})).toBe(false);
	});

	it("keeps a group shown while one of its items is retained", () => {
		const { matches, props, join } = setup();
		const asia = {};
		const kept = $state({ retained: false });
		join(item("Japan", asia), {
			facts: { text: () => "Korea", group: asia, retained: () => kept.retained },
		});

		props.query = "fr";
		flushSync();
		expect(matches.isGroupHidden(asia)).toBe(true);

		kept.retained = true;
		expect(matches.isGroupHidden(asia)).toBe(false);
	});

	describe("the highlight", () => {
		it("is dropped when the results change", () => {
			const { props, list, join } = setup();
			join(item("France"), item("Finland"), item("Japan"));
			list.activeIndex = 2;

			props.query = "f";
			flushSync();

			expect(list.activeIndex).toBe(null);
		});

		it("moves to the first match with autoHighlight, and to none for no match", () => {
			const { props, list, join } = setup({ autoHighlight: true });
			join(item("France"), item("Japan"));
			expect(list.activeIndex).toBe(null);

			props.query = "ja";
			flushSync();
			expect(list.activeIndex).toBe(0);

			list.activeIndex = null;
			props.query = "zz";
			flushSync();
			expect(list.activeIndex).toBe(null);
		});

		it("highlights the first item with autoHighlight `always`, even without a query", () => {
			const { matches, list, join } = setup({ autoHighlight: "always" });
			join(item("France"));

			expect(matches.autoHighlightEnabled).toBe(true);
			expect(list.activeIndex).toBe(0);
		});

		it("is dropped when the user edits the query, unless autoHighlight places it", () => {
			const { matches, props, list } = setup();
			list.activeIndex = 1;
			matches.edited();
			expect(list.activeIndex).toBe(null);

			props.autoHighlight = true;
			list.activeIndex = 1;
			matches.edited();
			expect(list.activeIndex).toBe(1);
		});

		it("stays on an item the rendered list keeps in place, and is dropped when it moves", () => {
			const { list } = setup();
			const [a, b, c] = [{}, {}, {}];
			list.elements = [a, b];
			flushSync();
			list.activeIndex = 0;
			list.elements = [a, b, c];
			flushSync();
			expect(list.activeIndex).toBe(0);

			list.elements = [b, a, c];
			flushSync();

			expect(list.activeIndex).toBe(null);
		});

		it("stays on one of the first items of a list that mounted without any", () => {
			const { list } = setup();
			const [a, b] = [{}, {}];
			list.activeIndex = 0;
			list.elements = [a, b];
			flushSync();
			expect(list.activeIndex).toBe(0);

			list.elements = [];
			flushSync();

			expect(list.activeIndex).toBe(null);
		});

		it("forgets the rendered list once it unmounts", () => {
			const { list } = setup();
			const [a, b] = [{}, {}];
			list.elements = [a];
			flushSync();
			list.mounted = false;
			flushSync();
			list.mounted = true;
			list.activeIndex = 0;
			list.elements = [b];
			flushSync();

			expect(list.activeIndex).toBe(0);
		});
	});
});
