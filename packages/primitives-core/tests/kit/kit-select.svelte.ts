// A SelectStore as Select.Root builds it, on the fake platform, and items registered as
// Select.Item registers them: for the tests of Select's stores.
import { flushSync } from "svelte";

import {
	SelectItemStore,
	type SelectFilterProviderView,
	SelectStore,
	type SelectStoreProps,
} from "../../src/components/select/index.js";
import {
	type FieldRootView,
	type FieldsetView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../src/foundation/kernel/index.js";
import { PopupTree } from "../../src/foundation/popup-base/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";
import { intlLocale } from "./kit-intl-locale.js";
import { itemFacts, type ListItem } from "./kit-list.js";
import { element, event } from "./kit-stand-ins.js";

type Props = SelectStoreProps<PlatformTypes> & { open: boolean | undefined; value: unknown };

/** Select.Root's props as `$state`, the way the component exposes them, with both bindings. */
export type SelectProps = { -readonly [K in keyof Props]: Props[K] };

const DEFAULTS: SelectProps = {
	open: undefined,
	defaultOpen: undefined,
	onOpenChange: undefined,
	onOpenChangeComplete: undefined,
	triggerId: undefined,
	defaultTriggerId: undefined,
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	id: undefined,
	name: undefined,
	disabled: undefined,
	readOnly: undefined,
	required: undefined,
	modal: undefined,
	multiple: undefined,
	highlightItemOnHover: undefined,
	onItemHighlighted: undefined,
	items: undefined,
	itemToStringLabel: undefined,
	itemToStringValue: undefined,
	isItemEqualToValue: undefined,
};

export interface SelectOptions {
	/** The field around the select: `NULL_FIELD` unless given. */
	field?: FieldRootView;
	/** The fieldset around the select: `NULL_FIELDSET` unless given. */
	fieldset?: FieldsetView;
	/** The labelable around the select: `NULL_LABELABLE` unless given. */
	labelable?: LabelableView;
	/** False leaves the store unconnected; by default it connects in an effect root, as the Root does. */
	connect?: boolean;
	/** The Select.FilterProvider around the Root, which makes the select filterable. */
	filter?: SelectFilterProviderView<PlatformTypes>;
}

/** An item of a test's select: its value, and the facts its element reports. */
export interface SelectItem extends ListItem {
	readonly value: unknown;
}

/**
 * A SelectStore over `$state` props with `open` and `value` bound to them, on a fake platform
 * whose document order is the order items are added in. `addItems` registers items as their
 * parts do; `disconnect` tears down what `connect()` set up, and also runs when the test finishes.
 */
export function createSelect(initial: Partial<SelectProps> = {}, options: SelectOptions = {}) {
	const props = $state<SelectProps>({ ...DEFAULTS, ...initial });
	const order: object[] = [];
	const platform = createFakePlatform({
		order: { compare: (a, b) => order.indexOf(a) - order.indexOf(b) },
		// A filterable select matches its items with the runtime's collator.
		locale: { collator: intlLocale.collator },
		events: { none: () => event("none") },
	});
	const store = new SelectStore(() => props, {
		open: bound(
			() => props.open,
			(next) => (props.open = next),
		),
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		field: options.field ?? NULL_FIELD,
		fieldset: options.fieldset ?? NULL_FIELDSET,
		labelable: options.labelable ?? NULL_LABELABLE,
		defaultId: "select",
		// The platform's focus moves nothing here.
		listFocus: { focusItem: () => () => {}, scrollItem: () => {} },
		filter: options.filter ?? null,
		defaultPopupId: "popup",
		tree: new PopupTree(),
		nested: false,
		platform,
	});
	const disconnect = options.connect === false ? () => {} : root(() => store.connect());
	flushSync();

	/**
	 * Builds an item store per entry, in document order after the items added before, and registers
	 * its element. Each item's `disabled` prop is `false` until the test changes it.
	 */
	function addItems(items: readonly (SelectItem | string)[]) {
		const added = items.map((entry) => {
			const item = typeof entry === "string" ? { value: entry, label: entry } : entry;
			const itemProps = $state({ value: item.value, disabled: false });
			const itemStore = new SelectItemStore(() => itemProps, { select: store });
			const itemElement = element(item.label);
			order.push(itemElement);
			itemStore.entry.register(itemElement, () => itemFacts(item));
			return { store: itemStore, props: itemProps, element: itemElement };
		});
		flushSync();
		return added;
	}

	return { props, store, scheduler: platform.scheduler, addItems, disconnect };
}
