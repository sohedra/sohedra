// The focused state RadioGroup gives its Field as focus moves among, into and out of its radios,
// and as the focused radio or group is disabled or unmounts without a blur event.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { RadioSpec } from "./fixtures/radio-group-demo.svelte";
import RadioGroupInField from "./fixtures/radio-group-in-field.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

/** Focuses `testid`'s element from a script, as focus moves without a pointer or a key. */
function focus(testid: string) {
	(page.getByTestId(testid).element() as HTMLElement).focus();
}

const field = () => page.getByTestId("field");

describe("RadioGroup", () => {
	describe("in a Field", () => {
		describe("the field's focused state, when focus leaves without a blur event", () => {
			const groups = (props: { firstMounted?: boolean; firstDisabled?: boolean } = {}) => ({
				field: { "data-testid": "field" },
				group: { "data-testid": "first", disabled: props.firstDisabled ?? false },
				radios: props.firstMounted === false ? [] : [radio("a", "first-radio")],
			});

			it("goes once the focused group becomes disabled", async () => {
				const screen = await render(RadioGroupInField, groups());

				focus("first-radio");
				await expect.element(field()).toHaveAttribute("data-focused", "");

				await screen.rerender(groups({ firstDisabled: true }));

				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			it("goes once the focused group's radios unmount", async () => {
				const screen = await render(RadioGroupInField, groups());

				focus("first-radio");
				await expect.element(field()).toHaveAttribute("data-focused", "");

				await screen.rerender(groups({ firstMounted: false }));

				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			it("stays when a radio focused before unmounts after focus moved to another", async () => {
				const radios = (firstMounted: boolean) => [
					{ key: "first", ...radio("a", "first-radio"), show: firstMounted },
					{ key: "second", ...radio("b", "second-radio") },
				];
				const screen = await render(RadioGroupInField, {
					field: { "data-testid": "field" },
					radios: radios(true),
				});
				const second = screen.getByTestId("second-radio");

				focus("first-radio");
				focus("second-radio");

				await expect.element(second).toHaveFocus();
				await expect.element(field()).toHaveAttribute("data-focused", "");

				await screen.rerender({ radios: radios(false) });

				await expect.element(second).toHaveFocus();
				await expect.element(field()).toHaveAttribute("data-focused", "");
			});

			it("goes once the focused radio unmounts, though its group stays", async () => {
				const radios = (firstMounted: boolean) => [
					{ key: "first", ...radio("a", "first-radio"), show: firstMounted },
					{ key: "second", ...radio("b") },
				];
				const screen = await render(RadioGroupInField, {
					field: { "data-testid": "field" },
					radios: radios(true),
				});

				focus("first-radio");
				await expect.element(field()).toHaveAttribute("data-focused", "");

				await screen.rerender({ radios: radios(false) });

				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			it("goes once focus leaves the group from an element in it that isn't a radio", async () => {
				await render(RadioGroupInField, {
					field: { "data-testid": "field" },
					outside: true,
					innerInput: true,
					radios: [radio("a", "radio-a")],
				});

				focus("radio-a");
				focus("inner-input");
				await expect.element(field()).toHaveAttribute("data-focused", "");

				focus("after");

				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			it("doesn't come when focus lands on a disabled radio", async () => {
				const screen = await render(RadioGroupInField, {
					field: { "data-testid": "field" },
					radios: [radio("a", "disabled-radio", { disabled: true }), radio("b")],
				});

				focus("disabled-radio");

				await expect.element(screen.getByTestId("disabled-radio")).toHaveFocus();
				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			const firstAndSecond = (firstDisabled: boolean) => ({
				field: { "data-testid": "field" },
				radios: [
					{ key: "a", ...radio("a", "first-radio", { disabled: firstDisabled }) },
					{ key: "b", ...radio("b", "second-radio") },
				],
			});

			it("doesn't come back when a radio disabled while focused is focused again", async () => {
				const screen = await render(RadioGroupInField, firstAndSecond(false));
				const first = screen.getByTestId("first-radio");

				focus("first-radio");
				await expect.element(field()).toHaveAttribute("data-focused", "");

				await screen.rerender(firstAndSecond(true));
				await expect.element(field()).not.toHaveAttribute("data-focused");

				(first.element() as HTMLElement).blur();
				focus("first-radio");

				await expect.element(first).toHaveFocus();
				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			it("comes back when a radio that kept focus while disabled is enabled again", async () => {
				const screen = await render(RadioGroupInField, firstAndSecond(false));
				const first = screen.getByTestId("first-radio");

				focus("first-radio");

				await screen.rerender(firstAndSecond(true));
				await expect.element(first).toHaveFocus();
				await expect.element(field()).not.toHaveAttribute("data-focused");

				await screen.rerender(firstAndSecond(false));
				await expect.element(field()).toHaveAttribute("data-focused", "");
			});

			it("doesn't come when focus lands on a radio its Field.Item disables", async () => {
				await render(RadioGroupInField, {
					field: { "data-testid": "field" },
					radios: [
						{ ...radio("a", "disabled-radio"), item: { disabled: true } },
						{ ...radio("b"), item: true },
					],
				});

				focus("disabled-radio");

				await expect.element(field()).not.toHaveAttribute("data-focused");
			});

			it("comes back when an arrow key moves focus from a disabled radio to an enabled one", async () => {
				const screen = await render(RadioGroupInField, firstAndSecond(false));
				const second = screen.getByTestId("second-radio");

				focus("first-radio");
				await expect.element(field()).toHaveAttribute("data-focused", "");

				await screen.rerender(firstAndSecond(true));
				await expect.element(field()).not.toHaveAttribute("data-focused");

				await userEvent.keyboard("{ArrowDown}");

				await expect.element(second).toHaveFocus();
				await expect.element(field()).toHaveAttribute("data-focused", "");
			});
		});
	});
});
