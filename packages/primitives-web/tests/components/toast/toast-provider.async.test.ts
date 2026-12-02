// Toast.Provider in async mode: props of an update that suspends forever and never commits must
// not reach the toasts added meanwhile. Run only in async mode.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastAbandonedProvider from "./fixtures/toast-abandoned-provider.svelte";

describe("<Toast.Provider />", () => {
	useFakeTime();

	// The committed timeout (5000) must hold while the update to 1000 is abandoned.
	// oxlint-disable-next-line vitest/no-disabled-tests -- a known failure, kept until it is fixed
	it.skip("does not sync provider props from an abandoned render", async () => {
		const onClose = vi.fn();
		const suspendedRender = vi.fn();

		await render(ToastAbandonedProvider, { onClose, onSuspendedRender: suspendedRender });

		dispatch(page.getByRole("button", { name: "Start suspended update" }), "click");
		await settle();
		expect(suspendedRender).toHaveBeenCalled();

		dispatch(page.getByRole("button", { name: "add" }), "click");

		await rest(1001);
		expect(onClose).not.toHaveBeenCalled();

		await rest(4000);
		expect(onClose).toHaveBeenCalledTimes(1);
	});
});
