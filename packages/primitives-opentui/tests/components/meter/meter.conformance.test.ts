// The part contract, on every part of Meter.
import { Meter } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import MeterWrapper from "./fixtures/meter-wrapper.svelte";

describeConformance("Meter.Root", {
	part: Meter.Root,
	props: { value: 40 },
});

describeConformance("Meter.Track", {
	part: Meter.Track,

	wrapper: MeterWrapper,
});

describeConformance("Meter.Indicator", {
	part: Meter.Indicator,

	wrapper: MeterWrapper,
});

describeConformance("Meter.Value", {
	part: Meter.Value,
	isText: true,
	wrapper: MeterWrapper,
});

describeConformance("Meter.Label", {
	part: Meter.Label,

	wrapper: MeterWrapper,
});
