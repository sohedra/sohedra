// FieldControlLink: a control's link to its field, attached while it lives, with the field's form
// registration that follows it.

import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { FieldControlLink } from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createField } from "../../kit/kit-form.svelte.js";

describe("FieldControlLink", () => {
	describe("form registration", () => {
		it("keeps its field's registration with the form when the control's value changes", () => {
			const { field, form, unregister } = createField({ connect: true });
			const control = $state({ checked: false });
			const link = new FieldControlLink(
				() => ({
					value: control.checked,
					name: undefined,
					filled: control.checked,
					disabled: false,
				}),
				{ field },
			);
			root(() => link.connect());
			flushSync();
			expect(form.registerField).toHaveBeenCalledOnce();

			control.checked = true;
			flushSync();
			control.checked = false;
			flushSync();

			expect(form.registerField).toHaveBeenCalledOnce();
			expect(unregister).not.toHaveBeenCalled();
		});
	});
});
