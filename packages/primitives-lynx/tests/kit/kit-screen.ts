import { fireEvent, screen, userEvent, type ScreenElement } from "@sohedra/svelte-lynx/testing";

export const byId = (id: string): ScreenElement => screen.getByTestId(id);
export const tap = (id: string): Promise<void> => userEvent.tap(byId(id));
export const isShown = (id: string): boolean => screen.queryAllByTestId(id).length > 0;
export const classesOf = (id: string): string[] => String(byId(id).attribute("class")).split(" ");

/** The overlay a popup is drawn in, which a phone's Back asks to close. */
export function overlayOf(id: string): ScreenElement {
	let at: ScreenElement | null = byId(id);
	while (at && at.tag !== "overlay") {
		at = at.parent;
	}
	return at!;
}

/** Android's Back, which only the overlay on top hears. */
export const goBack = (id = "popup"): Promise<void> => fireEvent(overlayOf(id), "requestclose");
