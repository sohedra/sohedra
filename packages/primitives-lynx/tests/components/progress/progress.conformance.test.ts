// The part contract, on every part of Progress.
import type { ProgressRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ProgressRootState>("Progress.Root", {
	props: { value: 40 },
	state: {
		on: { min: 0, max: 40 },
		off: { min: 0, max: 100 },
		isOn: (state) => state.status === "complete",
		className: "ui-complete",
	},
});

describeConformance<ProgressRootState>("Progress.Track", {
	wrapper: "progress",
	state: {
		on: { value: 100 },
		off: { value: 40 },
		isOn: (state) => state.status === "complete",
		className: "ui-complete",
	},
});

describeConformance<ProgressRootState>("Progress.Indicator", {
	wrapper: "progress",
	state: {
		on: { value: 100 },
		off: { value: 40 },
		isOn: (state) => state.status === "complete",
		className: "ui-complete",
	},
});

describeConformance<ProgressRootState>("Progress.Value", {
	wrapper: "progress",
	tag: "text",
	state: {
		on: { value: 100 },
		off: { value: 40 },
		isOn: (state) => state.status === "complete",
		className: "ui-complete",
	},
});

describeConformance<ProgressRootState>("Progress.Label", {
	wrapper: "progress",
	state: {
		on: { value: 100 },
		off: { value: 40 },
		isOn: (state) => state.status === "complete",
		className: "ui-complete",
	},
});
