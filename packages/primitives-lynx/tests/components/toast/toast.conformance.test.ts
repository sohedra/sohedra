// The part contract, on Toast's parts.
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";

const toast = { id: "toast", type: "success" };
const inProvider = {
	wrapper: "toast",
	state: { on: { in: "provider" }, isOn: () => true },
} satisfies ConformanceSetup<object>;
/** A part of a toast, which shows its type. */
const inToast: ConformanceSetup<{ type?: string }> = {
	wrapper: "toast",
	state: { on: {}, isOn: ({ type }) => type === "success", className: "ui-type-success" },
};

describeConformance("Toast.Viewport", inProvider);
describeConformance("Toast.Root", { ...inProvider, props: { toast } });
describeConformance("Toast.Positioner", { ...inProvider, props: { toast } });
describeConformance("Toast.Content", { wrapper: "toast", state: { on: {}, isOn: () => true } });
describeConformance("Toast.Title", { ...inToast, tag: "text" });
describeConformance("Toast.Description", { ...inToast, tag: "text" });
describeConformance("Toast.Close", inToast);
describeConformance("Toast.Action", inToast);
