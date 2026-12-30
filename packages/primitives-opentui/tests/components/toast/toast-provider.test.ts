import { describe, expect, it, vi } from "vitest";

import { drawToasts } from "../../kit/kit-toast.js";

describe("Toast.Provider", () => {
	it("shows the newest toast first, each with its title, description, action and type", async () => {
		const onPress = vi.fn();
		const { add, click, screen } = await drawToasts();
		await add({ id: "a", title: "Saved" });
		await add({
			id: "b",
			title: "Archived",
			description: "1 thread",
			type: "success",
			actionProps: { children: "Undo", onPress },
		});
		expect(
			screen()
				.slice(4, 11)
				.map((line) => line.trim()),
		).toEqual(["success", "Archived", "1 thread", "Undo x", "-", "Saved", "x"]);
		await click("b action");
		expect(onPress).toHaveBeenCalledOnce();
		expect(screen()[5]).toContain("Archived");
	});

	it("takes toasts from inside too, by `useToastManager`, whose list follows them", async () => {
		const { app, act, shown } = await drawToasts({ hasManager: false });
		const own = app.own();
		await act(() => void own.add({ id: "a", title: "Saved", data: { size: 3 } }));
		expect(shown()).toEqual(["Saved"]);
		expect(own.toasts[0]!.data).toEqual({ size: 3 });
		await act(() => own.update("a", ({ data }) => ({ title: `Saved ${data!.size}` })));
		expect(shown()).toEqual(["Saved 3"]);
		await act(() => void own.add({ title: "Sent" }));
		await act(() => own.close("a"));
		expect(shown()).toEqual(["Sent"]);
		await act(() => own.close());
		expect(own.toasts).toEqual([]);
	});

	it("gives a toast an id of its own unless it has one", async () => {
		const { manager, act, add, shown } = await drawToasts();
		const id = await add({ title: "Saved" });
		expect(id).not.toBe("");
		await act(() => manager.close(id));
		expect(shown()).toEqual([]);
	});

	it("does nothing with what the manager is told while there is no provider", async () => {
		const { manager, props, act, add, shown } = await drawToasts({ mounted: false });
		manager.add({ title: "Lost" });
		props.mounted = true;
		await act();
		expect(shown()).toEqual([]);
		await add({ title: "Saved" });
		expect(shown()).toEqual(["Saved"]);
	});

	describe("the time a toast stays", () => {
		it("is 5 seconds, unless `timeout` says otherwise, for all or for one", async () => {
			const { add, wait, shown, props } = await drawToasts({ provider: { timeout: undefined } });
			await add({ title: "Usual" });
			await add({ title: "Short", timeout: 1000 });
			await add({ title: "Kept", timeout: 0 });
			await wait(999);
			expect(shown()).toEqual(["Kept", "Short", "Usual"]);
			await wait(1);
			expect(shown()).toEqual(["Kept", "Usual"]);
			await wait(3999);
			expect(shown()).toEqual(["Kept", "Usual"]);
			await wait(1);
			expect(shown()).toEqual(["Kept"]);
			props.provider = { timeout: 200 };
			await add({ title: "Quick" });
			await wait(200);
			expect(shown()).toEqual(["Kept"]);
		});

		it("starts anew when the toast is given another, not when only its words change", async () => {
			const { manager, act, add, wait, shown } = await drawToasts({ provider: { timeout: 1000 } });
			await add({ id: "a", title: "A" });
			await add({ id: "b", title: "B" });
			await wait(600);
			await act(() => manager.update("a", { title: "A2" }));
			await act(() => manager.update("b", { timeout: 1000 }));
			await wait(400);
			expect(shown()).toEqual(["B"]);
			await wait(600);
			expect(shown()).toEqual([]);
		});

		it("ends when a toast that stayed is given one, and the other way around", async () => {
			const { manager, act, add, wait, shown } = await drawToasts();
			await add({ id: "a", title: "A" });
			await add({ id: "b", title: "B", timeout: 500 });
			await act(() => {
				manager.update("a", { timeout: 500 });
				manager.update("b", { timeout: 0 });
			});
			await wait(500);
			expect(shown()).toEqual(["B"]);
		});

		it("doesn't outlive the provider", async () => {
			const onClose = vi.fn();
			const { props, act, add, wait } = await drawToasts();
			await add({ title: "Saved", timeout: 100, onClose });
			props.mounted = false;
			await act();
			await wait(200);
			expect(onClose).not.toHaveBeenCalled();
			expect(vi.getTimerCount()).toBe(0);
		});
	});

	describe("`limit`", () => {
		it("hides the oldest past 3 until there is room, and gives them neither Tab nor F6", async () => {
			const { add, click, shown, linesOf, f6, press, focused, focus } = await drawToasts();
			for (const title of ["1", "2", "3", "4"]) {
				await add({ id: title, title });
			}
			expect(shown()).toEqual(["4", "3", "2"]);
			expect(linesOf("1")).toBeNull();
			await focus("first");
			await f6();
			const seen: (string | null)[] = [];
			for (let i = 0; i < 6; i++) {
				await press("Tab");
				seen.push(focused());
			}
			expect(seen).toEqual(["4", "4 close", "3", "3 close", "2", "2 close"]);
			await click("3 close");
			expect(shown()).toEqual(["4", "2", "1"]);
		});

		it("follows its prop, and lets the time of a hidden toast run", async () => {
			const { props, act, add, wait, shown } = await drawToasts({ provider: { limit: 1 } });
			await add({ title: "Old", timeout: 100 });
			await add({ title: "New" });
			expect(shown()).toEqual(["New"]);
			props.provider = { limit: 2 };
			await act();
			expect(shown()).toEqual(["New", "Old"]);
			props.provider = { limit: 1 };
			await act();
			await wait(100);
			props.provider = { limit: 2 };
			await act();
			expect(shown()).toEqual(["New"]);
		});
	});
});

describe("Toast.createToastManager", () => {
	it("updates a toast, and counts how often", async () => {
		const { manager, act, add, linesOf } = await drawToasts();
		await add({ id: "a", title: "Saving", type: "busy" });
		await act(() => manager.update("a", { title: "Saved", type: "done" }));
		expect(linesOf("a title")).toEqual(["Saved"]);
		expect(linesOf("a kind")).toEqual(["done x1"]);
		await act(() =>
			manager.update("a", ({ title }) => ({ description: `${String(title)} twice` })),
		);
		expect(linesOf("a description")).toEqual(["Saved twice"]);
		expect(linesOf("a kind")).toEqual(["done x2"]);
		await act(() => manager.update("gone", { title: "Lost" }));
	});

	it("updates a toast that is added again in place, and starts its time anew", async () => {
		const { add, wait, shown, linesOf } = await drawToasts();
		await add({ id: "a", title: "One", timeout: 500 });
		await add({ id: "b", title: "Two" });
		await wait(400);
		expect(await add({ id: "a", title: "One more", timeout: 500 })).toBe("a");
		expect(shown()).toEqual(["Two", "One more"]);
		expect(linesOf("a kind")).toEqual(["x1"]);
		await wait(400);
		expect(shown()).toEqual(["Two", "One more"]);
		await wait(100);
		expect(shown()).toEqual(["Two"]);
	});

	it("closes one toast or all, and tells each once that it closed and that it is gone", async () => {
		const { log, manager, act, add, shown } = await drawToasts();
		const told = (id: string) => ({
			id,
			title: id,
			onClose: () => void log.push(`${id} closed`),
			onRemove: () => void log.push(`${id} gone`),
		});
		await add(told("a"));
		await add(told("b"));
		await add(told("c"));
		await act(() => {
			manager.close("b");
			manager.close("b");
		});
		expect(log.splice(0)).toEqual(["b closed", "b gone"]);
		expect(shown()).toEqual(["c", "a"]);
		await act(() => manager.close());
		expect(shown()).toEqual([]);
		expect(log).toEqual(["c closed", "a closed", "c gone", "a gone"]);
	});

	it("adds a toast anew while the one with its id goes, which tells nothing of that", async () => {
		const { log, manager, act, add, shown, linesOf } = await drawToasts();
		await add({ id: "a", title: "Old", onRemove: () => void log.push("old gone") });
		await act(() => {
			manager.close("a");
			manager.add({ id: "a", title: "New" });
		});
		expect(shown()).toEqual(["New"]);
		expect(linesOf("a kind")).toEqual(["-"]);
		expect(log).toEqual([]);
	});

	describe("promise", () => {
		it("shows a toast that waits, then what came of it", async () => {
			const { manager, act, screen, wait } = await drawToasts({ provider: { timeout: 500 } });
			let resolve: (count: number) => void = () => {};
			const work = new Promise<number>((done) => (resolve = done));
			let result: Promise<number> | undefined;
			await act(() => {
				result = manager.promise(work, {
					loading: "Sending",
					success: (count) => ({ title: "Sent", description: `${count} sent` }),
					error: "Failed",
				});
			});
			const lines = () =>
				screen()
					.map((line) => line.trim())
					.join("\n");
			expect(lines()).toContain("loading\nSending");
			await wait(5000);
			expect(lines()).toContain("Sending");
			await act(() => resolve(3));
			expect(lines()).toContain("success x1\nSent\n3 sent");
			await expect(result).resolves.toBe(3);
			await wait(500);
			expect(lines()).not.toContain("Sent");
		});

		it("shows what went wrong, and still rejects", async () => {
			const { manager, act, screen } = await drawToasts();
			let result: Promise<unknown> | undefined;
			await act(() => {
				result = manager.promise(Promise.reject(new Error("offline")), {
					loading: { title: "Sending" },
					success: "Sent",
					error: (error: Error) => `No: ${error.message}`,
				});
				result.catch(() => {});
			});
			expect(screen().join("\n")).toMatch(/error x1\s+Sending\s+No: offline/);
			await expect(result).rejects.toThrow("offline");
		});

		it("doesn't bring back a toast that was closed while it waited", async () => {
			const { manager, act, screen, shown } = await drawToasts();
			let resolve: (value: string) => void = () => {};
			await act(() => {
				void manager.promise(new Promise<string>((done) => (resolve = done)), {
					loading: { id: "a", title: "Sending" },
					success: "Sent",
					error: "Failed",
				});
			});
			await act(() => manager.close("a"));
			await act(() => resolve(""));
			expect(shown()).toEqual([]);
			expect(screen().join("")).not.toContain("Sent");
		});
	});
});
