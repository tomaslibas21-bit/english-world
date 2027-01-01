// The length of two to four numbers, without rubbish. The browser's own Math.hypot wants every number in a box of its own and makes a list of them, each time: with twenty thousand
// questions a picture (the flags' cloth, wheels on the ground, who stands in whose way) that was a third of the hundred megabytes of rubbish the town made every second, and each
// clearing-up of it is a moment in which the picture stands still: a few milliseconds on a computer with room, up to 0.8 seconds on one whose memory is full (the owner's laptop, 1 January 2027).
// For as long as the page lives; the answers are the same to the last digit but one.
const own = Math.hypot;
Math.hypot = function hypot(x = 0, y = 0, z = 0, w?: number, v?: number, u?: number) {
  return w === undefined ? Math.sqrt(x * x + y * y + z * z) : v === undefined ? Math.sqrt(x * x + y * y + z * z + w * w) : own(x, y, z, w, v, u ?? 0);
};
export {};
