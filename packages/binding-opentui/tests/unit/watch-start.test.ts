import type * as fs from "node:fs";
import { writeFileSync } from "node:fs";
import path from "node:path";

import { expect, it, onTestFinished, vi } from "vitest";

import { watchFile } from "../../src/build/hot-reload.ts";
import { appFolder } from "../helpers/app-folder.ts";

// A watch tells of nothing that happens before it has begun, which can take a while.
vi.mock("node:fs", async (importActual) => ({
	...(await importActual<typeof fs>()),
	watch: () => {},
}));

it("a file that changes before the watch on its folder has begun is seen", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	vi.useFakeTimers();
	onTestFinished(() => {
		vi.useRealTimers();
		warn.mockRestore();
	});
	const file = path.join(
		appFolder({ "state.svelte.ts": "one", "same.svelte.ts": "same" }),
		"state.svelte.ts",
	);
	watchFile(file, "one");
	watchFile(file.replace("state", "same"), "same");
	writeFileSync(file, "two");
	await vi.advanceTimersByTimeAsync(2000);
	expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining(`${file} changed`));
});
