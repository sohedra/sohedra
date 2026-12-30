import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/toast/index.js";
import type { Toast, ToastManager, ToastObject } from "../../../src/index.js";

describe("Toast's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.Toast).sort()).toEqual([
			"Action",
			"Arrow",
			"Close",
			"Content",
			"Description",
			"Portal",
			"Positioner",
			"Provider",
			"Root",
			"Title",
			"Viewport",
			"createToastManager",
			"useToastManager",
		]);
	});

	it("type the data that a manager's toasts carry", () => {
		interface Upload {
			readonly count: number;
		}
		const manager = entry.Toast.createToastManager<Upload>();
		expectTypeOf(manager).toEqualTypeOf<ToastManager<Upload>>();
		manager.update("none", ({ data }) => {
			expectTypeOf(data).toEqualTypeOf<Upload | undefined>();
			return {};
		});
		expectTypeOf<Toast.Root.Props["toast"]>().toExtend<ToastObject<object>>();
	});
});
