// Written by `node reel.mjs site` in css-reel. Do not edit it here.
// Imported on demand so that a lesson page downloads its own lesson and no other.
export const LOAD = {
  'auto-grid': () => import('./concepts/pro/auto-grid.js'),
  'concentric': () => import('./concepts/pro/concentric.js'),
  'fluid-type': () => import('./concepts/pro/fluid-type.js'),
  'has': () => import('./concepts/pro/has.js'),
  'height-auto': () => import('./concepts/pro/height-auto.js'),
  'subgrid': () => import('./concepts/pro/subgrid.js'),
};
