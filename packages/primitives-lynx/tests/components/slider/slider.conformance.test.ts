// The part contract, on Slider's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

const state = {
	on: { disabled: true },
	isOn: ({ disabled }: { disabled: boolean }) => disabled,
	className: "ui-disabled",
};

describeConformance("Slider.Root", { state });
describeConformance("Slider.Label", { wrapper: "slider", state });
describeConformance("Slider.Value", { wrapper: "slider", tag: "text", state });
describeConformance("Slider.Control", { wrapper: "slider", state });
describeConformance("Slider.Track", { wrapper: "slider", state });
describeConformance("Slider.Indicator", { wrapper: "slider", state });
describeConformance("Slider.Thumb", { wrapper: "slider", state });
