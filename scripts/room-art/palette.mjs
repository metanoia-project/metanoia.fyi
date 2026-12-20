// Material ramps for Metanoia's own room pieces. Each ramp has five tones:
// highlight edge, top, lit side (faces down-left), shaded side (faces
// down-right), outline. Same build as the pack's ramps: few tones, warm
// darks, outlines in the material's own darkest colour rather than pure
// black. See docs/art-style.md.

export const RAMPS = {
  // Wood, warm orange.
  wood: ['#eda85d', '#eb872c', '#c26b24', '#743b0e', '#3c1300'],
  // Polished metal: rails, legs, frames.
  chrome: ['#ffffff', '#d6dee2', '#b3b4b0', '#5d6667', '#1a2426'],
  // Dark painted metal and plastic.
  graphite: ['#6a6870', '#565457', '#45464c', '#2d3036', '#101010'],
  // Fabric.
  ink: ['#5a5c66', '#3a3c44', '#3a3c44', '#25262a', '#0e0e12'],
  paper: ['#ffffff', '#eef1ef', '#e4e9e7', '#b4c2c3', '#3a4446'],
  ember: ['#f6b26b', '#e9893c', '#df823d', '#a9572a', '#3c1300'],
  teal: ['#8fd0d0', '#4b9193', '#4b9193', '#2b6968', '#0b1f1e'],
  sand: ['#f5e3c0', '#e1c89c', '#d8bd8f', '#a98c62', '#3a2a1a'],
  // Greys for pieces the room tints to the owner's colours (multiply).
  tint: ['#ffffff', '#e6e6e6', '#cfcfcf', '#9a9a9a', '#2e2e2e'],
  wine: ['#e57a6a', '#b72525', '#b72525', '#8d0d1e', '#22030a'],
};
