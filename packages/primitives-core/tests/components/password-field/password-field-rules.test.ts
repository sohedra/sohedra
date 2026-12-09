// nextRevealed: the visibility each change asks for, from the current one and the one the field
// started with.
import { describe, expect, it } from "vitest";

import { nextRevealed } from "../../../src/components/password-field/password-field-rules.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";

describe("nextRevealed", () => {
	it.each([
		{ reason: REASONS.none, current: false, initial: false, next: true },
		{ reason: REASONS.none, current: true, initial: false, next: false },
		{ reason: REASONS.formSubmit, current: true, initial: true, next: false },
		{ reason: REASONS.formSubmit, current: false, initial: true, next: false },
		{ reason: REASONS.formReset, current: false, initial: true, next: true },
		{ reason: REASONS.formReset, current: true, initial: false, next: false },
	])("asks for $next on $reason from $current (started $initial)", (row) => {
		expect(nextRevealed(row.reason, row.current, row.initial)).toBe(row.next);
	});
});
