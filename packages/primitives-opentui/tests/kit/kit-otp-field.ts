import type { ComponentProps } from "svelte";

import OtpFieldApp from "../components/otp-field/fixtures/otp-field-app.svelte";
import { drawEntry } from "./kit-entry.js";

export type AppProps = ComponentProps<typeof OtpFieldApp>;

/** The app's form with a code of four digits, each in `slot <its index>`. */
export async function drawOtpField(props: AppProps = {}) {
	const field = await drawEntry(OtpFieldApp, props, { width: 60, height: 20 });
	const { act, focus, linesOf } = field;
	return {
		...field,
		/** The slots as they are drawn: `_` for an empty one, the one that takes the next character in `[]`. */
		slots: () => (linesOf("code") ?? []).join("").replaceAll("[ ]", "[_]").replaceAll(" ", ""),
		/** Focuses the slot at `index`. */
		enter: (index = 0) => focus(`slot ${index}`),
		/** Waits until the field knows whether focus went to another slot. */
		settle: () => act(() => new Promise((done) => setTimeout(done, 5))),
	};
}
