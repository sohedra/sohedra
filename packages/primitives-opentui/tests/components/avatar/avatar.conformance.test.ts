import { Avatar } from "../../../src/index.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import AvatarWrapper from "./fixtures/avatar-wrapper.svelte";

describeConformance("Avatar.Root", { part: Avatar.Root });

describeConformance("Avatar.Fallback", {
	part: Avatar.Fallback,
	wrapper: AvatarWrapper,
});
