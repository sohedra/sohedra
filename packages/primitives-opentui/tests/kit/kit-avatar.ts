import type { ComponentProps } from "svelte";

import AvatarApp from "../components/avatar/fixtures/avatar-app.svelte";
import { drawScreen } from "./kit-screen.svelte.js";

/** One red pixel. */
export const PICTURE = Uint8Array.from(
	atob(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
	),
	(character) => character.charCodeAt(0),
);

/** What is no picture. */
export const BROKEN = Uint8Array.of(1, 2, 3);

/** A picture that arrives when the test says so. */
export function slowPicture() {
	let arrive = (_bytes: Uint8Array) => {};
	const arrived = new Promise<Uint8Array>((resolve) => (arrive = resolve));
	const body = new ReadableStream<Uint8Array>({
		async start(controller) {
			controller.enqueue(await arrived);
			controller.close();
		},
	});
	return { source: new Response(body), arrive: (bytes = PICTURE) => arrive(bytes) };
}

/** The app's avatar. */
export async function drawAvatar(props: ComponentProps<typeof AvatarApp> = {}) {
	const avatar = await drawScreen(AvatarApp, props);
	const { act, linesOf } = avatar;
	return {
		...avatar,
		/** Whether the picture is on the screen. */
		showsImage: () => linesOf("image") !== null,
		/** The words of the fallback; `null` while it isn't there. */
		fallback: () => linesOf("fallback")?.[0] ?? null,
		/** What the root says of the image. */
		status: () => linesOf("status")![0],
		wait: (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms))),
	};
}
