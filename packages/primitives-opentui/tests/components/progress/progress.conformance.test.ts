// The part contract, on every part of Progress.
import { Progress, type ProgressRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import ProgressWrapper from "./fixtures/progress-wrapper.svelte";

describeConformance<ProgressRootState>("Progress.Root", {
	part: Progress.Root,
	props: { value: 40 },
	state: {
		on: { min: 0, max: 40 },
		isOn: (state) => state.status === "complete",
	},
});

describeConformance<ProgressRootState>("Progress.Track", {
	part: Progress.Track,

	wrapper: ProgressWrapper,

	state: {
		on: { value: 100 },
		isOn: (state) => state.status === "complete",
	},
});

describeConformance<ProgressRootState>("Progress.Indicator", {
	part: Progress.Indicator,

	wrapper: ProgressWrapper,

	state: {
		on: { value: 100 },
		isOn: (state) => state.status === "complete",
	},
});

describeConformance<ProgressRootState>("Progress.Value", {
	part: Progress.Value,
	isText: true,
	wrapper: ProgressWrapper,

	state: {
		on: { value: 100 },
		isOn: (state) => state.status === "complete",
	},
});

describeConformance<ProgressRootState>("Progress.Label", {
	part: Progress.Label,

	wrapper: ProgressWrapper,

	state: {
		on: { value: 100 },
		isOn: (state) => state.status === "complete",
	},
});
