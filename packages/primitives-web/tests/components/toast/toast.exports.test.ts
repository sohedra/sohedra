// The toast entry's runtime contract: the Toast namespace (parts, `useToastManager`,
// `createToastManager`), the data-attribute and CSS-variable groups, and the manager's types.
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "#lib/components/toast/index.js";
import { Toast } from "#lib/components/toast/index.js";
import * as library from "#lib/index.js";

describe("Toast exports", () => {
	it("gives the same Toast from the library and the toast entry", () => {
		expect(library.Toast).toBe(entry.Toast);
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
		expect(Object.keys(entry).sort()).toEqual([
			"Toast",
			"ToastActionDataAttributes",
			"ToastArrowDataAttributes",
			"ToastCloseDataAttributes",
			"ToastContentDataAttributes",
			"ToastDescriptionDataAttributes",
			"ToastPositionerCssVariables",
			"ToastPositionerDataAttributes",
			"ToastRootCssVariables",
			"ToastRootDataAttributes",
			"ToastTitleDataAttributes",
			"ToastViewportCssVariables",
			"ToastViewportDataAttributes",
		]);
	});

	it("creates toast managers", () => {
		const manager = entry.Toast.createToastManager();
		expect(typeof manager.add).toBe("function");
		expect(typeof manager[" subscribe"]).toBe("function");
	});
});

type ToastPayload = {
	id: string;
	count: number;
};

type CallableData = () => string;

describe("createToastManager types", () => {
	it("types the toast data", () => {
		const typedManager = Toast.createToastManager<ToastPayload>();

		const typedAddId = typedManager.add({
			title: "typed",
			data: {
				id: "typed",
				count: 1,
			},
		});
		expectTypeOf(typedAddId).toEqualTypeOf<string>();

		typedManager.add({
			title: "wrong-shape",
			data: {
				id: "test",
				// @ts-expect-error - message is not a valid property
				message: "not a number",
			},
		});

		typedManager.add({
			title: "wrong-shape",
			// @ts-expect-error - count is a missing property
			data: {
				id: "test",
			},
		});

		typedManager.add({
			title: "internal-state",
			// @ts-expect-error - transitionStatus is managed internally
			transitionStatus: "ending",
		});

		typedManager.update("typed", {
			data: {
				id: "typed-update",
				count: 2,
			},
		});

		typedManager.update("typed", {
			// @ts-expect-error - id is a missing property, `data` replaces the whole value
			data: {
				count: 2,
			},
		});

		typedManager.update("typed", (prevToast) => {
			expectTypeOf(prevToast.data).toEqualTypeOf<ToastPayload | undefined>();
			return { data: { id: "typed-update", count: 2 } };
		});

		// @ts-expect-error - count is a missing property, the updater returns the whole value
		typedManager.update("typed", () => ({ data: { id: "typed-update" } }));

		void typedManager.promise(Promise.resolve(2), {
			loading: {
				id: "typed",
				title: "loading",
				data: {
					id: "typed-loading",
					count: 0,
				},
			},
			success: (value) => ({
				title: `${value}`,
				data: {
					id: "typed-success",
					count: value,
				},
			}),
			error: "error",
		});

		void typedManager.promise(Promise.resolve(2), {
			loading: "loading",
			// @ts-expect-error - id is only accepted on loading
			success: { id: "typed", title: "success" },
			// @ts-expect-error - id is only accepted on loading
			error: { id: "typed", title: "error" },
		});

		const legacyManager = Toast.createToastManager();

		const legacyAddId = legacyManager.add<ToastPayload>({
			title: "legacy",
			data: {
				id: "legacy",
				count: 3,
			},
		});
		expectTypeOf(legacyAddId).toEqualTypeOf<string>();

		legacyManager.update<ToastPayload>("legacy", {
			data: {
				id: "legacy-update",
				count: 4,
			},
		});

		legacyManager.update<ToastPayload>("legacy", (prevToast) => ({
			data: { id: "legacy", count: (prevToast.data?.count ?? 0) + 1 },
		}));

		void legacyManager.promise<number, ToastPayload>(Promise.resolve(5), {
			loading: { id: "legacy", title: "loading" },
			success: (value) => ({
				title: `${value}`,
				data: {
					id: "legacy-success",
					count: value,
				},
			}),
			error: "error",
		});

		const callableManager = Toast.createToastManager<CallableData>();

		callableManager.add({ data: () => "initial" });

		callableManager.update("callable", { data: () => "replacement" });

		callableManager.update("callable", (prevToast) => {
			expectTypeOf(prevToast.data).toEqualTypeOf<CallableData | undefined>();
			return { data: prevToast.data };
		});

		void callableManager.promise(Promise.resolve(1), {
			loading: { data: () => "loading" },
			success: { data: () => "done" },
			error: "failed",
		});
	});
});

/** The useToastManager type cases; never called, as `useToastManager` needs a component's init. */
function useToastManagerTypes() {
	const typedManager = Toast.useToastManager<ToastPayload>();

	const typedToastData = typedManager.toasts[0]?.data;
	expectTypeOf(typedToastData).toEqualTypeOf<ToastPayload | undefined>();

	const typedAddId = typedManager.add({
		title: "typed",
		data: {
			id: "typed",
			count: 1,
		},
	});
	expectTypeOf(typedAddId).toEqualTypeOf<string>();

	typedManager.add({
		title: "wrong-shape",
		data: {
			id: "test",
			// @ts-expect-error - message is not a valid property
			message: "not a number",
		},
	});

	typedManager.add({
		title: "wrong-shape",
		// @ts-expect-error - count is a missing property
		data: {
			id: "test",
		},
	});

	typedManager.add({
		title: "internal-state",
		// @ts-expect-error - transitionStatus is managed internally
		transitionStatus: "ending",
	});

	typedManager.update("typed", {
		data: {
			id: "typed-update",
			count: 2,
		},
	});

	typedManager.update("typed", {
		// @ts-expect-error - id is a missing property, `data` replaces the whole value
		data: {
			count: 2,
		},
	});

	typedManager.update("typed", (prevToast) => {
		expectTypeOf(prevToast.data).toEqualTypeOf<ToastPayload | undefined>();
		return { data: { id: "typed-update", count: 2 } };
	});

	// @ts-expect-error - count is a missing property, the updater returns the whole value
	typedManager.update("typed", () => ({ data: { id: "typed-update" } }));

	void typedManager.promise(Promise.resolve(2), {
		loading: {
			id: "typed",
			title: "loading",
			data: {
				id: "typed-loading",
				count: 0,
			},
		},
		success: (value) => ({
			title: `${value}`,
			data: {
				id: "typed-success",
				count: value,
			},
		}),
		error: "error",
	});

	void typedManager.promise(Promise.resolve(2), {
		loading: "loading",
		// @ts-expect-error - id is only accepted on loading
		success: { id: "typed", title: "success" },
		// @ts-expect-error - id is only accepted on loading
		error: { id: "typed", title: "error" },
	});

	const legacyManager = Toast.useToastManager();

	const legacyAddId = legacyManager.add<ToastPayload>({
		title: "legacy",
		data: {
			id: "legacy",
			count: 3,
		},
	});
	expectTypeOf(legacyAddId).toEqualTypeOf<string>();

	legacyManager.update<ToastPayload>("legacy", {
		data: {
			id: "legacy-update",
			count: 4,
		},
	});

	legacyManager.update<ToastPayload>("legacy", (prevToast) => ({
		data: { id: "legacy", count: (prevToast.data?.count ?? 0) + 1 },
	}));

	void legacyManager.promise<number, ToastPayload>(Promise.resolve(5), {
		loading: { id: "legacy", title: "loading" },
		success: (value) => ({
			title: `${value}`,
			data: {
				id: "legacy-success",
				count: value,
			},
		}),
		error: "error",
	});

	const callableManager = Toast.useToastManager<CallableData>();

	callableManager.add({ data: () => "initial" });

	callableManager.update("callable", { data: () => "replacement" });

	callableManager.update("callable", (prevToast) => {
		expectTypeOf(prevToast.data).toEqualTypeOf<CallableData | undefined>();
		return { data: prevToast.data };
	});

	void callableManager.promise(Promise.resolve(1), {
		loading: { data: () => "loading" },
		success: { data: () => "done" },
		error: "failed",
	});
}

describe("useToastManager types", () => {
	it("types the toast data", () => {
		expectTypeOf(useToastManagerTypes).toBeFunction();
	});
});
