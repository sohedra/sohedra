// Form and Enter in a field: one validated submit when valid, a blocked one with the error shown.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { createRenderer, screen } from "../../shim/index.js";
import FormFields from "./fixtures/form-fields.svelte";

describe("Form (Sohedra)", () => {
	const { render } = createRenderer();

	describe("Enter", () => {
		it("submits a valid form once through Enter, validating once", async () => {
			const validate = vi.fn(() => null);
			const onFormSubmit = vi.fn();
			await render(FormFields, {
				form: { onFormSubmit },
				fields: [
					{
						root: { name: "name", validate },
						controls: [{ props: { defaultValue: "Ada", "data-testid": "name" } }],
					},
				],
			});

			await userEvent.type(screen.getByTestId("name"), "[Enter]");
			await new Promise((resolve) => setTimeout(resolve));
			flushSync();

			expect(onFormSubmit).toHaveBeenCalledTimes(1);
			expect(validate).toHaveBeenCalledTimes(1);
		});

		it("blocks an invalid implicit submit and shows the error", async () => {
			const onFormSubmit = vi.fn();
			await render(FormFields, {
				form: { onFormSubmit },
				fields: [
					{
						root: { name: "name" },
						controls: [{ props: { required: true, "data-testid": "name" } }],
						error: {},
					},
				],
			});

			await userEvent.type(screen.getByTestId("name"), "[Enter]");
			await new Promise((resolve) => setTimeout(resolve));
			flushSync();

			expect(onFormSubmit).not.toHaveBeenCalled();
			expect(screen.getByTestId("error")).toBeInTheDocument();
			expect(screen.getByTestId("name")).toHaveAttribute("aria-invalid", "true");
		});
	});
});
