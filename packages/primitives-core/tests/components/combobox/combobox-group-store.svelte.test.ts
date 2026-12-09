// ComboboxGroupStore: the items its Collection renders, and the label it assumes before its
// GroupLabel claims one.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { ComboboxGroupStore } from "../../../src/components/combobox/index.js";
import { root } from "../../kit/kit-effects.svelte.js";

function setup(items?: readonly unknown[]) {
	const props = $state<{ items: readonly unknown[] | undefined }>({ items });
	const group = new ComboboxGroupStore(() => props, { labelId: "label" });
	root(() => group.connect());
	flushSync();
	return { group, props };
}

describe("ComboboxGroupStore", () => {
	it("follows the items its Collection renders", () => {
		const { group, props } = setup(["a"]);
		expect(group.items).toEqual(["a"]);
		props.items = undefined;
		expect(group.items).toBe(undefined);
	});

	it("assumes its label id before its first effects, then follows the GroupLabel's claim", () => {
		const group = new ComboboxGroupStore(() => ({ items: undefined }), { labelId: "label" });
		expect(group.labelClaim.current).toBe("label");
		root(() => group.connect());
		flushSync();
		const release = group.labelClaim.claim({}, "custom");
		expect(group.labelClaim.current).toBe("custom");
		release();
		expect(group.labelClaim.current).toBe(undefined);
	});
});
