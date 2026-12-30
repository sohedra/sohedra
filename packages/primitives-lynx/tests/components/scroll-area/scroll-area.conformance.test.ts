import type { ScrollAreaRootState } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance<ScrollAreaRootState>("ScrollArea.Root", {});
describeConformance("ScrollArea.Viewport", { wrapper: "scroll-area", tag: "scroll-view" });
describeConformance("ScrollArea.Content", { wrapper: "scroll-area-viewport" });
