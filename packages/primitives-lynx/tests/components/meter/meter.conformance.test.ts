// The part contract, on every part of Meter.
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance("Meter.Root", {
	props: { value: 40 },
});

describeConformance("Meter.Track", {
	wrapper: "meter",
});

describeConformance("Meter.Indicator", {
	wrapper: "meter",
});

describeConformance("Meter.Value", {
	wrapper: "meter",
	tag: "text",
});

describeConformance("Meter.Label", {
	wrapper: "meter",
});
