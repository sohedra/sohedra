// Opens a popover fixture's outer popover on the engine fake, as Lynx would lay it out.
import { fireEvent } from "@sohedra/lynx/testing";

import { byId, report, type Box, type Lynx } from "./kit-layout.js";

/**
 * Taps `#outer-trigger`, laid out at `trigger`, and lays out `#outer-positioner` at 200 by 120 and
 * `#outer-arrow`, if there is one, at 12 by 12, on a page of 390 by 844. Returns the positioner.
 */
export async function openOuter(
	lynx: Lynx,
	trigger: Box = { left: 24, top: 60, width: 160, height: 40 },
): Promise<Element> {
	await report(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
	await report(byId("outer-trigger"), trigger, lynx);
	await fireEvent.tap(byId("outer-trigger"));
	const positioner = byId("outer-positioner");
	await report(positioner, { left: 0, top: 0, width: 200, height: 120 }, lynx);
	const arrow = document.querySelector("#outer-arrow");
	if (arrow) await report(arrow, { left: 0, top: 0, width: 12, height: 12 }, lynx);
	return positioner;
}
