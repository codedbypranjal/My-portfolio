/** Environment flags shared by every module. */
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const motionOK = !reduceMotion;
export const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
