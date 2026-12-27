// The part contract, on ScrollArea's parts.
import { ScrollArea } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import ScrollAreaWrapper from "./fixtures/scroll-area-wrapper.svelte";

describeConformance("ScrollArea.Root", { part: ScrollArea.Root });
describeConformance("ScrollArea.Viewport", {
	part: ScrollArea.Viewport,
	props: { height: 3 },
	wrapper: ScrollAreaWrapper,
});
describeConformance("ScrollArea.Content", {
	part: ScrollArea.Content,
	wrapper: ScrollAreaWrapper,
});
