// Every tuning number in one place. The race runs at a fixed 60 ticks per second.
// Distances are world units; sideways position `x` is in road half-widths (-1 and 1 are the edges).

export const TICKS_PER_SECOND = 60;
export const DT = 1 / TICKS_PER_SECOND;

export const SEGMENT_LENGTH = 200;
/** Half the road's width in world units, for drawing. */
export const ROAD_WIDTH = 2000;

export const MAX_SPEED = SEGMENT_LENGTH * 55;
export const ACCEL = MAX_SPEED / 4;
export const BRAKE = MAX_SPEED / 1.4;
export const COAST = MAX_SPEED / 7;
/** Off the road the buggy bogs down to this top speed. */
export const OFF_ROAD_LIMIT = MAX_SPEED / 3;
export const OFF_ROAD_DRAG = MAX_SPEED / 1.5;
/** How far the buggy may wander off the road before the scenery stops it. */
export const X_LIMIT = 2.4;

/** Sideways speed (half-widths per second) at full steer and full speed. */
export const STEER = 3.2;
/** How hard bends push the buggy outwards. */
export const CENTRIFUGAL = 0.32;

export const GRAVITY = 3200;
/** Upward speed off a log ramp at full speed; slower buggies jump lower. */
export const JUMP_SPEED = 1100;
/** Height that clears rocks and logs. */
export const CLEARS_LOW = 70;

/** After clipping a rock the buggy rides on two wheels for this long. */
export const TIP_SECONDS = 1.3;
export const CRASH_SECONDS = 1.6;

/** Half the buggy's width, in half-widths. */
export const CAR_HALF_WIDTH = 0.14;

export const START_SECONDS = 40;
export const CHECKPOINT_BONUS_SECONDS = 25;

export const POINTS_PER_SEGMENT = 10;
export const FLAG_POINTS = 150;
/** Bonus for collecting a full run of the five flag colours in order. */
export const FLAG_RUN_BONUS = 2000;
export const TIME_BONUS_PER_SECOND = 500;
