// The part contract, on Toast's parts.
import { Toast } from "../../../src/index.js";
import { describeConformance, type ConformanceSetup } from "../../conformance/conformance-part.js";
import ToastWrapper from "./fixtures/toast-wrapper.svelte";

const toast = { id: "toast", type: "success" };
const inProvider = {
	wrapper: ToastWrapper,
	state: { on: { in: "provider" }, isOn: () => true },
};
/** A part of a toast, which shows its type. */
const inToast = {
	wrapper: ToastWrapper,
	state: { on: {}, isOn: ({ type }: { type?: string }) => type === "success" },
} satisfies Partial<ConformanceSetup<{ type?: string }>>;

describeConformance("Toast.Viewport", { part: Toast.Viewport, ...inProvider });
describeConformance("Toast.Root", { part: Toast.Root, ...inProvider, props: { toast } });
describeConformance("Toast.Positioner", {
	part: Toast.Positioner,
	...inProvider,
	props: { toast },
});
describeConformance("Toast.Arrow", {
	part: Toast.Arrow,
	wrapper: ToastWrapper,
	state: { on: { in: "positioner" }, isOn: () => true },
});
describeConformance("Toast.Content", {
	part: Toast.Content,
	wrapper: ToastWrapper,
	state: { on: {}, isOn: () => true },
});
describeConformance("Toast.Title", { part: Toast.Title, isText: true, ...inToast });
describeConformance("Toast.Description", { part: Toast.Description, isText: true, ...inToast });
describeConformance("Toast.Close", { part: Toast.Close, ...inToast });
describeConformance("Toast.Action", { part: Toast.Action, ...inToast });
