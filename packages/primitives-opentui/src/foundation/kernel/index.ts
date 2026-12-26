// Kernel: what every terminal part uses: the platform of the renderer it draws on, the text
// direction, and its types.
export { DirectionContext, DirectionSetting, useDirection } from "./kernel-direction.js";
export { terminalPlatform, usePlatform } from "./kernel-platform.js";
export type { DirectionValue, OpenTUITypes, SohedraComponentProps } from "./kernel-types.js";
