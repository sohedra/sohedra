// Opens a popover fixture's outer popover, as Lynx would lay it out.
import {
	fireEvent,
	screen,
	userEvent,
	type Box,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";

/**
 * Taps the outer trigger, laid out at `trigger`, and lays out its positioner at 200 by 120 and its
 * arrow at 12 by 12, on a page of 390 by 844. Returns the positioner.
 */
export async function openOuter(
	trigger: Box = { left: 24, top: 60, width: 160, height: 40 },
): Promise<ScreenElement> {
	await fireEvent.layout(screen.getByTestId("page"), { left: 0, top: 0, width: 390, height: 844 });
	await fireEvent.layout(screen.getByTestId("outer-trigger"), trigger);
	await userEvent.tap(screen.getByTestId("outer-trigger"));
	const positioner = screen.getByTestId("outer-positioner");
	await fireEvent.layout(positioner, { left: 0, top: 0, width: 200, height: 120 });
	await fireEvent.layout(screen.getByTestId("outer-arrow"), {
		left: 0,
		top: 0,
		width: 12,
		height: 12,
	});
	return positioner;
}
