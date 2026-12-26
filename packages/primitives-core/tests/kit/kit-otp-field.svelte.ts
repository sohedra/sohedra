// An OTPFieldStore on the fake platform, with its slots, and what it asked the platform for.
import { flushSync } from "svelte";
import { vi } from "vitest";

import { OTPFieldStore } from "../../src/components/otp-field/otp-field-store.svelte.js";
import type { OTPFieldStoreProps } from "../../src/components/otp-field/otp-field-types.js";
import {
	type FieldRootView,
	type FieldsetView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../src/foundation/form/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
} from "../../src/foundation/kernel/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";

/** An event of the platform, which the store only hands on. */
export const event = { type: "event" } as never;

type Props = OTPFieldStoreProps<PlatformTypes>;
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & { value: string | undefined };

const defaults: MutableProps = {
	id: "otp",
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	onValueInvalid: undefined,
	onValueComplete: undefined,
	length: 4,
	autoSubmit: undefined,
	mask: undefined,
	autoComplete: undefined,
	inputMode: undefined,
	validationType: undefined,
	normalizeValue: undefined,
	disabled: undefined,
	readOnly: undefined,
	required: undefined,
	name: undefined,
	form: undefined,
	ariaLabelledBy: undefined,
	rtl: false,
};

/** Slots as elements the fake platform orders by creation. */
function createSlots(count: number) {
	return Array.from({ length: count }, (_, index) => ({ slot: index }));
}

/** The store over `initial` props, connected, with a slot for each character. */
export function createOTPField(
	initial: Partial<MutableProps> = {},
	options: {
		declineWrites?: boolean;
		field?: FieldRootView<PlatformTypes>;
		fieldset?: FieldsetView;
		/** The one text field under every slot, for a platform that has one. */
		fieldElement?: object;
	} = {},
) {
	const props = $state<MutableProps>({ ...defaults, ...initial });
	const elements = createSlots(props.length);
	const focus = vi.fn();
	const requestSubmit = vi.fn();
	const platform = createFakePlatform({
		order: { compare: (a, b) => elements.indexOf(a as never) - elements.indexOf(b as never) },
		focus: { focus },
		form: { requestSubmit },
	});
	let store!: OTPFieldStore;
	const destroy = root(() => {
		store = new OTPFieldStore(() => props, {
			// A binding that keeps its own value: writes are declined, `props.value` is the source.
			value: bound(
				() => props.value,
				options.declineWrites ? () => {} : (next) => (props.value = next),
			),
			field: options.field ?? NULL_FIELD,
			fieldset: options.fieldset ?? NULL_FIELDSET,
			labelable: NULL_LABELABLE,
			defaultId: "generated",
			platform,
			fieldElement: options.fieldElement && (() => options.fieldElement!),
		});
		store.connect();
		for (const element of elements) {
			store.slots.register(
				element,
				{ metadata: null, facts: () => ({}) as never },
				store.slots.createOwner(),
			);
		}
	});
	flushSync();
	return { props, store, elements, focus, requestSubmit, destroy, platform };
}

/** The details of a change for `reason`. */
export const change = (reason: Parameters<typeof createChangeEventDetails>[0]) =>
	createChangeEventDetails(reason, event) as never;
