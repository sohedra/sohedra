// Avatar.Root: its part contract (its only behaviour); its state, the loading status, renders no
// data attribute.
import type { Component } from "svelte";

import AvatarRoot from "#lib/components/avatar/avatar-root.svelte";
import type { AvatarRootState } from "#lib/components/avatar/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";

const rootSetup: ConformanceSetup<AvatarRootState> = {
	part: AvatarRoot as Component<Record<string, unknown>>,
	defaultTag: "span",
	server: {
		part: {
			url: new URL("../../../src/components/avatar/avatar-root.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Avatar.Root", () => rootSetup);
