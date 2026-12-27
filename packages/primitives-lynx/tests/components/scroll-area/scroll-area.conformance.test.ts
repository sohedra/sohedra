// The part contract, on ScrollArea's parts.
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance("ScrollArea.Root", {});
describeConformance("ScrollArea.Viewport", { wrapper: "scroll-area", tag: "scroll-view" });
describeConformance("ScrollArea.Content", { wrapper: "scroll-area" });
