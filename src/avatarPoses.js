// Poses for the avatar in the room, cut out of the picture of its FACE token
// (docs/room-interaction.md, tasks A0 and A2).
//
// The 64 x 64 token picture is one pose. Every avatar is drawn on the same
// body, so the same rows hold the same parts in every token (checked on
// tokens 1 and 2): head and neck above row 27, torso and arms down to row
// 45, then two legs from row 46 to row 55, the left at x 24-30, the right at
// x 31-37; the hand that holds the yo-yo is right of x 40, the string hangs
// from it at x 46 and the yo-yo is the 5 x 5 block at x 44-48, rows 45-49.
// The poses move these parts a pixel or two, the way paper dolls move.
//
// Every function takes the token picture with its background already cut
// away (a 64 x 64 canvas) and gives back canvases of the same size. All the
// frames keep the same width, so the room can swap them one for another
// without the figure jumping sideways, and the same lowest row, the feet.

const SIZE = 64;
const HIP = 46; // first row with two legs
const FEET = 55; // last row of the feet
const GAP = 31; // the legs are split at this column
const BODY_RIGHT = 40; // right of this: the arm with the yo-yo
const HAND_X = 46; // the column the string hangs in
const STRING_FROM = 32; // first row under the hand
const BALL = { x0: 44, x1: 48, y0: 45, y1: 49 };

const read = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, SIZE, SIZE);

const toCanvas = (img) => {
  const c = document.createElement('canvas');
  c.width = SIZE;
  c.height = SIZE;
  c.getContext('2d').putImageData(img, 0, 0);
  return c;
};

const copy = (img) => new ImageData(new Uint8ClampedArray(img.data), SIZE, SIZE);

// Copy the pixels of `from` that `take(x, y)` accepts into `to`, moved by
// (dx(x, y), dy(x, y)).
function carry(from, to, take, dx, dy) {
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (!take(x, y)) continue;
      const k = (y * SIZE + x) * 4;
      if (!from.data[k + 3]) continue;
      const nx = x + dx(x, y);
      const ny = y + dy(x, y);
      if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
      to.data.set(from.data.subarray(k, k + 4), (ny * SIZE + nx) * 4);
    }
  }
}

const isLeg = (x, y) => y >= HIP && x < BODY_RIGHT;
const isLeft = (x) => x < GAP;

// One step of the walk. Each leg swings from the hip: a row t of the way
// down moves t * swing columns sideways, and a lifted leg goes a row up.
// bob: how far the body rises on this beat.
function step({ left, right, liftLeft, liftRight, bob }, src) {
  const out = new ImageData(SIZE, SIZE);
  carry(src, out, (x, y) => !isLeg(x, y), () => 0, () => -bob);
  const t = (y) => (y - HIP) / (FEET - HIP);
  // The legs stay joined to the body: the top row of each leg stays at the
  // hip (and, when the body rises, grows up to meet it); a lifted leg is a
  // row shorter, its foot a row up.
  const leg = (mine, swing, lift) => {
    for (let b = 0; b <= bob; b += 1) carry(src, out, (x, y) => mine(x) && isLeg(x, y) && y === HIP, () => 0, () => -b);
    carry(src, out, (x, y) => mine(x) && isLeg(x, y) && y > HIP, (x, y) => Math.round(swing * t(y)), () => (lift ? -1 : 0));
  };
  leg((x) => isLeft(x), left, liftLeft);
  leg((x) => !isLeft(x), right, liftRight);
  return toCanvas(out);
}

// Four frames of a walk, the first with the left leg forward.
export function walkFrames(canvas) {
  const src = read(canvas);
  return [
    step({ left: -3, right: 3, liftLeft: false, liftRight: true, bob: 0 }, src),
    step({ left: 1, right: -1, liftLeft: false, liftRight: false, bob: 1 }, src),
    step({ left: 3, right: -3, liftLeft: true, liftRight: false, bob: 0 }, src),
    step({ left: -1, right: 1, liftLeft: false, liftRight: false, bob: 1 }, src),
  ];
}

// Seated, facing down and to the right, the way the token's face looks (the
// room mirrors it for the other way). Made to measure for each seat: the
// thighs lie flat on the seat, `long` columns forward along its diagonal
// (two across for each row down, as the room's floor runs) to the knees at
// its front edge; the shins hang `shin` rows down from there to the floor,
// in front of it, and stand in the token's own shoes. The room puts
// SIT_ANCHOR (under him, where he sits) on the seat's own sitting point.
// Seated, facing down and to the right as the token's face looks (the room
// mirrors it for the other way). The legs keep their own shape and width,
// as in the token, and bend twice, as a sitting body does: each one comes
// out of the bottom of the torso, the thigh lies along the seat forward
// (two columns across for each row down, as the room's floor runs) for
// `long` steps to the seat's front edge, bends at a rounded knee, and the
// shin goes straight down the seat's front for `shin` rows to the floor,
// in the token's own shoes. The far leg sits a little higher than the near
// one, as it is further back across the seat. The room puts SIT_ANCHOR,
// under his hips, on the seat.
export const SIT_ANCHOR = { x: 30, y: HIP + 4 };

export function sitFrame(canvas, long = 6, shin = 5) {
  const src = read(canvas);
  const out = new ImageData(SIZE, SIZE);
  const at = (x, y) => (y * SIZE + x) * 4;
  const pants = [...src.data.subarray(at(27, FEET - 4), at(27, FEET - 4) + 3)];
  const lift = (c, d) => c.map((v) => Math.max(0, Math.min(255, v + d)));
  // Shades of the trousers, so black ones still show their form.
  const dark = pants.reduce((a, b) => a + b, 0) < 120;
  const top = lift(pants, dark ? 70 : 40); // the top of the thigh, lit
  const side = lift(pants, dark ? 28 : 0);
  const shade = lift(pants, dark ? 12 : -30);
  const line = [0, 0, 0];
  const put = (x, y, rgb) => {
    if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) out.data.set([...rgb, 255], at(x, y));
  };
  const W = 6; // a leg's width, as on the token
  const leg = (hx, hy, shoe) => {
    // The thigh: its cross-section slid forward along the seat.
    for (let s2 = 0; s2 <= long; s2 += 1) {
      const x0 = hx + s2;
      const y0 = hy + Math.floor(s2 / 2);
      for (let x = x0; x <= x0 + W; x += 1) {
        put(x, y0 - 1, line);
        put(x, y0, top);
        put(x, y0 + 1, top);
        put(x, y0 + 2, side);
        put(x, y0 + 3, shade);
        put(x, y0 + 4, line);
      }
    }
    // The knee and the shin, straight down from the end of the thigh.
    const kx = hx + long;
    const ky = hy + Math.floor(long / 2);
    for (let y = ky + 1; y < ky + 4 + shin; y += 1) {
      put(kx - 1, y, line);
      for (let x = kx; x <= kx + W; x += 1) put(x, y, x === kx ? shade : x === kx + W ? top : side);
      put(kx + W + 1, y, line);
    }
    // A rounded knee: the outer corner of the bend cut.
    put(kx + W, ky - 1, [0, 0, 0, 0].slice(0, 3));
    out.data[at(kx + W, ky - 1) + 3] = 0;
    put(kx + W + 1, ky, line);
    for (let r = 0; r < 3; r += 1) {
      for (let x = 0; x < 7; x += 1) {
        const k = at(shoe + x, FEET - 2 + r);
        if (src.data[k + 3]) out.data.set(src.data.subarray(k, k + 4), at(kx - 1 + x, ky + 4 + shin + r));
      }
    }
  };
  leg(31, HIP - 2, 31); // the far leg, further back and a little higher
  leg(24, HIP, 24); // the near leg over it
  // The torso over the tops of the legs, so they come out of it.
  carry(src, out, (x, y) => !isLeg(x, y), () => 0, () => 0);
  return toCanvas(out);
}

// The yo-yo with its top at row `top` (45 hangs as drawn on the token, 33
// is in the hand): the string is drawn from the hand down to it.
function withYoyo(src, top) {
  const out = copy(src);
  const at = (x, y) => (y * SIZE + x) * 4;
  // Take the yo-yo and its string off.
  for (let y = STRING_FROM; y < SIZE; y += 1) for (let x = BALL.x0; x < SIZE; x += 1) out.data[at(x, y) + 3] = 0;
  const cord = src.data.subarray(at(HAND_X, 38), at(HAND_X, 38) + 4);
  for (let y = STRING_FROM; y < top; y += 1) out.data.set(cord, at(HAND_X, y));
  for (let y = BALL.y0; y <= BALL.y1; y += 1) {
    for (let x = BALL.x0; x <= BALL.x1; x += 1) {
      const k = at(x, y);
      if (!src.data[k + 3]) continue;
      out.data.set(src.data.subarray(k, k + 4), at(x, top + (y - BALL.y0)));
    }
  }
  return out;
}

// A throw: up to the hand, down to the floor and a moment there, back up
// to the hand, and let the yo-yo hang again. Rows of the yo-yo's top, a
// frame each.
export const THROW = [45, 41, 37, 33, 33, 37, 43, 49, 51, 51, 51, 47, 41, 35, 33, 33, 37, 41, 45];

export function throwFrames(canvas) {
  const src = read(canvas);
  return THROW.map((top) => toCanvas(withYoyo(src, top)));
}

// Is this a picture the poses fit: a 64 x 64 pixel-art avatar?
export const posable = (img) => img.width === SIZE && img.height === SIZE;

// The walk and the throw: { walk: [4], throw: [19] }; sitting is made for
// each seat (sitFrame).
export function poseSet(canvas) {
  return { walk: walkFrames(canvas), throw: throwFrames(canvas) };
}
