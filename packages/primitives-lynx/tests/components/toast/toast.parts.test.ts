import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { later } from "../../kit/kit-time.js";
import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	holdClock,
	isShown,
	tap,
	toasts,
} from "../../kit/kit-toast.js";
import ToastOwnParts from "./fixtures/toast-own-parts.svelte";

holdClock();

type OwnParts = ComponentProps<typeof ToastOwnParts>;
const draw = (toast: OwnParts["toast"], props: Omit<OwnParts, "toast"> = {}) =>
	render(ToastOwnParts, { props: { toast, ...props } });

describe("Toast.Title, Toast.Description and Toast.Action", () => {
	it.each([undefined, null, ""])("aren't there for a toast that has %j", async (value) => {
		await draw({ title: value, description: value, actionProps: { children: value } });
		expect(["title", "description", "action"].filter((id) => isShown(id))).toEqual([]);
	});

	it("show a number, 0 too", async () => {
		await draw({ title: 0, description: 12, actionProps: { children: 0 } });
		expect(["title", "description", "action"].map((id) => byId(id).text)).toEqual(["0", "12", "0"]);
	});

	it("show the app's own content, over the toast's but for the action's", async () => {
		await draw({ title: "Sent", description: "To Ada", actionProps: { children: "Undo" } });
		expect(byId("own title").text).toBe("Sent");
		expect(byId("own description").text).toBe("Always here");
		expect(byId("own action").text).toBe("Undo");
	});

	it("say the toast's type, which the app's snippets read too", async () => {
		const { rerender } = await draw({ title: "Sent", type: "success" });
		expect(byId("type").text).toBe("success");
		for (const id of ["toast", "title", "own description", "own action", "close"]) {
			expect(classesOf(id)).toContain("ui-type-success");
		}
		await rerender({ toast: { title: "Sent" } });
		expect(byId("type").text).toBe("plain");
		expect(classesOf("title").join()).not.toContain("ui-type");
	});
});

describe("Toast.Action", () => {
	it("runs the toast's own handler, in place of the part's", async () => {
		const log: string[] = [];
		const ontap = vi.fn();
		const { rerender } = await draw({ title: "Sent" }, { log });
		await tap("own action");
		expect(log).toEqual(["own action"]);
		await rerender({ toast: { title: "Sent", actionProps: { children: "Undo", ontap } } });
		await later(1);
		await tap("own action");
		expect(ontap).toHaveBeenCalledOnce();
	});

	it("hears a desktop's Enter", async () => {
		const ontap = vi.fn();
		const { add, desktop } = await drawDesktop();
		await add("mail", { actionProps: { children: "Undo", ontap } });
		await desktop.focus(byId("mail action"));
		await desktop.press("Enter");
		expect([ontap.mock.calls.length, toasts()]).toEqual([1, ["mail"]]);
	});
});

describe("Toast.Close", () => {
	it("closes its toast alone", async () => {
		const { add } = await drawPhone();
		await add("one");
		await add("two");
		await tap("one close");
		await later();
		expect(toasts()).toEqual(["two"]);
	});

	it("closes it for a desktop's Space", async () => {
		const { add, desktop } = await drawDesktop();
		await add("one");
		await desktop.focus(byId("one close"));
		await desktop.press(" ");
		await later();
		expect(toasts()).toEqual([]);
	});

	it("is the app's own button, whose handler runs once, and which can be off", async () => {
		const log: string[] = [];
		const { rerender } = await draw({ title: "Sent" }, { log });
		await tap("close");
		expect(log).toEqual(["close"]);
		await rerender({ isCloseOff: true });
		await later(1);
		await tap("close");
		expect(log).toEqual(["close"]);
	});
});
