import { render } from "@sohedra/svelte-lynx/testing";
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { Toast } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import { later } from "../../kit/kit-time.js";
import { byId, drawPhone, holdClock, isShown, settled, tap, toasts } from "../../kit/kit-toast.js";
import ToastTwo from "./fixtures/toast-two.svelte";

holdClock();

const title = (id: string) => byId(`${id} title`).text;
const description = (id: string) => byId(`${id} description`).text;

describe("A toast manager's add", () => {
	it("shows the toast's title, description and action, the newest first", async () => {
		const { manager } = await drawPhone();
		const undo = vi.fn();
		manager.add({
			id: "archived",
			title: "Archived",
			description: "1 thread",
			actionProps: { children: "Undo", ontap: undo },
		});
		const sent = manager.add({ title: "Sent" });
		await settled();
		expect(toasts()).toEqual([sent, "archived"]);
		expect([title("archived"), description("archived")]).toEqual(["Archived", "1 thread"]);
		expect(byId("archived action").text).toBe("Undo");
		await tap("archived action");
		expect(undo).toHaveBeenCalledOnce();
		expect(toasts()).toEqual([sent, "archived"]);
	});

	it("gives each toast an id of its own", async () => {
		const { manager } = await drawPhone();
		const ids = [manager.add({ title: "One" }), manager.add({ title: "Two" })];
		await settled();
		expect([...new Set(ids)]).toHaveLength(2);
		expect(toasts()).toEqual(ids.toReversed());
	});

	it("updates the toast that has the id already, in its place", async () => {
		const { add } = await drawPhone();
		await add("save", { title: "Saving" });
		await add("other");
		await add("save", { title: "Saved" });
		expect([toasts(), title("save")]).toEqual([["other", "save"], "Saved"]);
	});

	it("shows a toast anew that is on its way out, whose removal it doesn't tell of", async () => {
		const [onClose, onRemove] = [vi.fn(), vi.fn()];
		const { manager, add } = await drawPhone();
		await add("save", { title: "Saving", onClose, onRemove });
		await add("other");
		startTransitions();
		manager.close("save");
		await settled();
		expect(toasts()).toEqual(["other", "save"]);
		await add("save", { title: "Saved", onRemove });
		await later(6000);
		expect([toasts(), title("save")]).toEqual([["save", "other"], "Saved"]);
		expect([onClose.mock.calls.length, onRemove.mock.calls.length]).toEqual([1, 0]);
	});

	it("shows nothing while no provider has the manager", async () => {
		const { manager, rerender } = await drawPhone({ hasProvider: false });
		manager.add({ id: "early", title: "Early" });
		await rerender({ hasProvider: true });
		await settled();
		expect(toasts()).toEqual([]);
		manager.add({ id: "late", title: "Late" });
		await settled();
		expect(toasts()).toEqual(["late"]);
	});
});

describe("A toast manager's update", () => {
	it("changes what the toast shows, by its fields or a function of the toast", async () => {
		const { manager, add } = await drawPhone();
		await add("upload", { title: "1 file", data: { count: 1 } });
		manager.update("upload", { description: "Uploading" });
		await settled();
		expect([title("upload"), description("upload")]).toEqual(["1 file", "Uploading"]);
		manager.update("upload", ({ data }) => ({
			title: `${(data as { count: number }).count + 1} files`,
			description: null,
		}));
		await settled();
		expect([title("upload"), isShown("upload description")]).toEqual(["2 files", false]);
	});

	it("leaves a toast alone that is on its way out, or that isn't there", async () => {
		const updates = vi.fn(() => ({ title: "Late" }));
		const { manager, add } = await drawPhone();
		await add("save");
		startTransitions();
		manager.close("save");
		manager.update("save", updates);
		manager.update("none", updates);
		await settled();
		expect([title("save"), updates.mock.calls]).toEqual(["save", []]);
	});
});

describe("A toast manager's close", () => {
	it("closes one toast, or all without an id, and tells each of them once", async () => {
		const onClose = vi.fn();
		const { manager, add } = await drawPhone();
		for (const id of ["one", "two", "three"]) {
			await add(id, { onClose: () => onClose(id) });
		}
		manager.close("two");
		await later();
		expect(toasts()).toEqual(["three", "one"]);
		manager.close();
		await later();
		expect(toasts()).toEqual([]);
		expect(onClose.mock.calls).toEqual([["two"], ["three"], ["one"]]);
	});

	it("tells of the close at once, and of the removal once the toast has animated out", async () => {
		const [onClose, onRemove] = [vi.fn(), vi.fn()];
		const { manager, add } = await drawPhone();
		await add("save", { onClose, onRemove });
		startTransitions();
		manager.close("save");
		manager.close("save");
		await settled();
		expect([onClose.mock.calls.length, onRemove.mock.calls.length]).toEqual([1, 0]);
		await later(6000);
		expect([toasts(), onClose.mock.calls.length, onRemove.mock.calls.length]).toEqual([[], 1, 1]);
	});
});

describe("A toast manager's promise", () => {
	/** A promise that the test settles. */
	function pending() {
		let resolve!: (value: number) => void;
		let reject!: (error: Error) => void;
		const promise = new Promise<number>((...settle) => ([resolve, reject] = settle));
		return { promise, resolve, reject };
	}
	const options = {
		loading: { id: "mail", title: "Sending" },
		success: (count: number) => ({ title: "Sent", description: `${count} files` }),
		error: (error: Error) => error.message,
	};

	it("turns into the result, which it gives on", async () => {
		const { manager } = await drawPhone();
		const { promise, resolve } = pending();
		const handled = manager.promise(promise, options);
		await settled();
		expect([title("mail"), byId("mail").attribute("class")]).toEqual([
			"Sending",
			expect.stringContaining("ui-type-loading"),
		]);
		resolve(3);
		await expect(handled).resolves.toBe(3);
		await settled();
		expect([title("mail"), description("mail")]).toEqual(["Sent", "3 files"]);
		expect(byId("mail").attribute("class")).toContain("ui-type-success");
	});

	it("turns into the error, whose text alone is the description, and still fails", async () => {
		const { manager } = await drawPhone();
		const { promise, reject } = pending();
		const handled = manager.promise(promise, options);
		reject(new Error("No network"));
		await expect(handled).rejects.toThrow("No network");
		await settled();
		expect(description("mail")).toBe("No network");
		expect(byId("mail").attribute("class")).toContain("ui-type-error");
	});

	it("stays open as long as it takes, and then for its usual time", async () => {
		const { manager } = await drawPhone({ timeout: 3000 });
		const { promise, resolve } = pending();
		void manager.promise(promise, { ...options, success: "Sent" });
		await settled();
		await later(60_000);
		expect(toasts()).toEqual(["mail"]);
		resolve(1);
		await promise;
		await settled();
		await later(2900);
		expect(toasts()).toEqual(["mail"]);
		await later(200);
		await later();
		expect(toasts()).toEqual([]);
	});

	it("stays away once the user has closed it", async () => {
		const { manager } = await drawPhone();
		const { promise, resolve } = pending();
		void manager.promise(promise, options);
		await settled();
		await tap("mail close");
		await later();
		resolve(1);
		await promise;
		await settled();
		expect(toasts()).toEqual([]);
	});
});

describe("Two providers", () => {
	it("show each its own manager's toasts, or both those of one", async () => {
		const [mail, files] = [Toast.createToastManager(), Toast.createToastManager()];
		const { rerender } = await render(ToastTwo, { props: { managers: [mail, files] } });
		mail.add({ title: "Sent" });
		files.add({ title: "Saved" });
		flushSync();
		await later(1);
		expect(["first", "second"].map((id) => byId(id).text)).toEqual(["Sent", "Saved"]);
		await rerender({ managers: [mail, mail] });
		mail.add({ title: "Again" });
		files.add({ title: "Unheard" });
		flushSync();
		await later(1);
		expect(["first", "second"].map((id) => byId(id).text)).toEqual(["AgainSent", "AgainSaved"]);
	});
});

describe("useToastManager", () => {
	it("gives the parts in a provider its toasts, and all that a manager does", async () => {
		await render(ToastTwo, { props: { managers: [undefined, undefined] } });
		expect(byId("first count").text).toBe("0");
		await tap("first add");
		await later(1);
		expect([byId("first").text, byId("first count").text]).toEqual(["Draft", "1"]);
		await tap("first update");
		await later(1);
		expect(byId("first").text).toBe("Draft 2");
		expect(byId("second count").text).toBe("0");
		await tap("first close");
		await later();
		expect(byId("first count").text).toBe("0");
	});
});
