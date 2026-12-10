// A ComboboxStore as Combobox.Root or Autocomplete.Root (the `autocomplete` variant) builds it, on
// the fake platform, with its props as `$state` and its bindings. `script` answers what the
// platform view reports and scripts the platform's form service.
import { flushSync } from "svelte";

import {
	type ComboboxPlatformView,
	ComboboxStore,
	type ComboboxStoreProps,
	type ComboboxVariant,
} from "../../src/components/combobox/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../src/foundation/form/index.js";
import { bound, type FormService, type PlatformTypes } from "../../src/foundation/kernel/index.js";
import { PopupTree } from "../../src/foundation/popup-base/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";
import { intlLocale } from "./kit-intl-locale.js";
import { event } from "./kit-stand-ins.js";

type Props = ComboboxStoreProps<PlatformTypes> & { open: boolean | undefined; value: unknown };

/** The Root's props as the test writes them (the component's getters read them). */
export type AutocompleteProps = Record<keyof Props, unknown>;

/** What a test scripts: the platform view's answers, and the form service. */
export interface ComboboxScript {
	readonly platformView?: Partial<ComboboxPlatformView<PlatformTypes>>;
	readonly form?: Partial<FormService<PlatformTypes>>;
}

function createStore(
	variant: ComboboxVariant,
	initial: Record<string, unknown>,
	script: ComboboxScript,
) {
	const props = $state<Record<string, unknown>>({
		open: undefined,
		value: undefined,
		inputValue: undefined,
		...initial,
	});
	const platform = createFakePlatform({
		locale: { collator: intlLocale.collator },
		form: script.form,
	});
	// Boundary: the test writes any prop; the store reads the ones it knows.
	const store = new ComboboxStore<PlatformTypes>(() => props as unknown as Props, {
		variant,
		open: bound(
			() => props.open as boolean | undefined,
			(next) => (props.open = next),
		),
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		inputValue: bound(
			() => props.inputValue as string | undefined,
			(next) => (props.inputValue = next),
		),
		field: NULL_FIELD,
		fieldset: NULL_FIELDSET,
		labelable: NULL_LABELABLE,
		defaultId: "combobox",
		// The platform's focus moves nothing here.
		listFocus: { focusItem: () => () => {}, scrollItem: () => {} },
		changeEvent: () => event("none"),
		platformView: {
			inputText: () => null,
			inputFocused: () => false,
			positionerVisible: () => false,
			inlineInDialog: () => false,
			gridRow: () => null,
			inForm: () => false,
			keyboardClick: () => false,
			...script.platformView,
		},
		defaultPopupId: "popup",
		tree: new PopupTree(),
		nested: false,
		platform,
	});
	root(() => store.connect());
	flushSync();
	return { props, store, platform };
}

/** A connected autocomplete store and its props; `initial` overrides the props' defaults. */
export function createAutocomplete(
	initial: Partial<AutocompleteProps> = {},
	script: ComboboxScript = {},
) {
	return createStore("autocomplete", initial, script);
}

/** A connected combobox store (Combobox.Root's variant) and its props. */
export function createCombobox(initial: Record<string, unknown> = {}, script: ComboboxScript = {}) {
	return createStore("combobox", initial, script);
}
