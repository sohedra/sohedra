import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

import { turn } from "./app-page.ts";

/** Waits until Node has collected what no code has anymore. */
export async function collected(): Promise<void> {
	setFlagsFromString("--expose-gc");
	// Boundary: the flag adds it to contexts made after it.
	const collect = runInNewContext("gc") as () => void;
	for (let turns = 0; turns < 3; turns++) {
		collect();
		await turn();
	}
}
