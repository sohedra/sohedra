// The shared native form-reset listener: one task after an unprevented reset of the control's own
// form, in its own document or shadow root.
import { afterEach, describe, expect, it, vi } from "vitest";

import { onFormReset as connectFormReset } from "#lib/foundation/form/index.js";

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("connectFormReset", () => {
	const cleanups: (() => void)[] = [];

	afterEach(() => {
		cleanups.splice(0).forEach((cleanup) => cleanup());
	});

	function formWithInput(parent: ParentNode = document.body) {
		const form = document.createElement("form");
		const input = document.createElement("input");
		input.defaultValue = "start";
		form.append(input);
		parent.append(form);
		cleanups.push(() => form.remove());
		return { form, input };
	}

	function connect(input: Element, onReset: () => void) {
		const off = connectFormReset(input, onReset);
		cleanups.push(off);
		return off;
	}

	it("calls onReset a task after the reset, once the browser restored the control", async () => {
		const { form, input } = formWithInput();
		const seen: string[] = [];
		connect(input, () => seen.push(input.value));
		input.value = "edited";

		form.reset();
		expect(seen).toEqual([]);

		await nextTask();
		expect(seen).toEqual(["start"]);
	});

	it("skips a reset a later listener prevented", async () => {
		const { form, input } = formWithInput();
		const onReset = vi.fn();
		connect(input, onReset);
		form.addEventListener("reset", (event) => event.preventDefault());

		form.reset();
		await nextTask();

		expect(onReset).not.toHaveBeenCalled();
	});

	it("ignores the reset of another form", async () => {
		const { input } = formWithInput();
		const other = formWithInput();
		const onReset = vi.fn();
		connect(input, onReset);

		other.form.reset();
		await nextTask();

		expect(onReset).not.toHaveBeenCalled();
	});

	it("follows a control associated through its form attribute", async () => {
		const { form } = formWithInput();
		form.id = "outer-form";
		const input = document.createElement("input");
		input.setAttribute("form", "outer-form");
		document.body.append(input);
		cleanups.push(() => input.remove());
		const onReset = vi.fn();
		connect(input, onReset);

		form.reset();
		await nextTask();

		expect(onReset).toHaveBeenCalledTimes(1);
	});

	it("ignores an element outside any form", async () => {
		const { form } = formWithInput();
		const div = document.body.appendChild(document.createElement("div"));
		cleanups.push(() => div.remove());
		const onReset = vi.fn();
		connect(div, onReset);

		form.reset();
		await nextTask();

		expect(onReset).not.toHaveBeenCalled();
	});

	it("follows a reset inside a shadow root", async () => {
		const host = document.body.appendChild(document.createElement("div"));
		cleanups.push(() => host.remove());
		const shadow = host.attachShadow({ mode: "open" });
		const { form, input } = formWithInput(shadow);
		const onReset = vi.fn();
		connect(input, onReset);

		form.reset();
		await nextTask();

		expect(onReset).toHaveBeenCalledTimes(1);
	});

	it("runs once for back-to-back resets", async () => {
		const { form, input } = formWithInput();
		const onReset = vi.fn();
		connect(input, onReset);

		form.reset();
		form.reset();
		await nextTask();

		expect(onReset).toHaveBeenCalledTimes(1);
	});

	it("removes the listener and drops a pending reset on cleanup", async () => {
		const { form, input } = formWithInput();
		const onReset = vi.fn();
		const off = connect(input, onReset);

		form.reset();
		off();
		await nextTask();
		form.reset();
		await nextTask();

		expect(onReset).not.toHaveBeenCalled();
	});
});
