import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OTPField } from "../../../src/index.js";
import { drawOtpField } from "../../kit/kit-otp-field.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("OTPField", () => {
	it("throws for an Input outside a Root", async () => {
		// Boundary: the part takes no `log`, which `drawScreen` gives an app.
		const part = OTPField.Input as unknown as Component<{ log?: string[] }>;
		await expect(drawScreen(part, {})).rejects.toThrow(
			"Sohedra: <OTPField.Input> must be placed within <OTPField.Root>.",
		);
	});

	it.each([
		{ props: { length: 4, slots: 3 }, says: "Received `length={4}` but rendered 3 inputs." },
		{ props: { length: 0, slots: 1 }, says: "`length` must be a positive integer." },
	])("tells of a wrong length: $says", async ({ props, says }) => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await drawOtpField(props);
		expect(warned.mock.calls.flat().join(" ")).toContain(says);
	});
});
