// The part contract, on Avatar's parts with content. Avatar.Image has none: avatar-image.
import { describeConformance } from "../../conformance/conformance-part.js";

describeConformance("Avatar.Root", {});

describeConformance("Avatar.Fallback", { wrapper: "avatar" });
