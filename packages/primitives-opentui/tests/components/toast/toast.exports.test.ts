import { describe, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/toast/index.js";
import type { Toast, ToastRootProps } from "../../../src/components/toast/index.js";

interface File {
	name: string;
}

describe("Toast exports", () => {
	it("types a manager's data, in what it is given and what it gives back", () => {
		const manager = entry.Toast.createToastManager<File>();
		expectTypeOf(manager.add).parameter(0).toHaveProperty("data").toEqualTypeOf<File | undefined>();
		manager.update("a", ({ data }) => {
			expectTypeOf(data).toEqualTypeOf<File | undefined>();
			return { title: data?.name };
		});
		expectTypeOf(entry.Toast.useToastManager<File>)
			.returns.toHaveProperty("toasts")
			.items.toHaveProperty("data")
			.toEqualTypeOf<File | undefined>();
	});

	it("types a promise's result, and gives it back", () => {
		const manager = entry.Toast.createToastManager();
		const sent = manager.promise(Promise.resolve(3), {
			loading: "Sending",
			success: (count) => {
				expectTypeOf(count).toEqualTypeOf<number>();
				return `${count} sent`;
			},
			error: "Failed",
		});
		expectTypeOf(sent).toEqualTypeOf<Promise<number>>();
	});

	it("types the Root's props in its namespace and flat", () => {
		expectTypeOf<Toast.Root.Props>().toEqualTypeOf<ToastRootProps>();
	});
});
