/** The state of Meter.Root, which its `render` snippet, `class` and `style` receive. */
export interface MeterRootState {}
/** Meter.Track's state: the same as the root's. */
export interface MeterTrackState extends MeterRootState {}
/** Meter.Indicator's state: the same as the root's. */
export interface MeterIndicatorState extends MeterRootState {}
/** Meter.Value's state: the same as the root's. */
export interface MeterValueState extends MeterRootState {}
/** Meter.Label's state: the same as the root's. */
export interface MeterLabelState extends MeterRootState {}
