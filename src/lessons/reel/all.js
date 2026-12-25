// Written by `node reel.mjs site` in css-reel. Do not edit it here.
import autoGrid from './concepts/pro/auto-grid.js';
import autoGridSupport from './support/auto-grid.json';
import concentric from './concepts/pro/concentric.js';
import concentricSupport from './support/concentric.json';
import fluidType from './concepts/pro/fluid-type.js';
import fluidTypeSupport from './support/fluid-type.json';
import has from './concepts/pro/has.js';
import hasSupport from './support/has.json';
import heightAuto from './concepts/pro/height-auto.js';
import heightAutoSupport from './support/height-auto.json';
import subgrid from './concepts/pro/subgrid.js';
import subgridSupport from './support/subgrid.json';

export const LESSONS = {
  'auto-grid': { concept: autoGrid, support: autoGridSupport },
  'concentric': { concept: concentric, support: concentricSupport },
  'fluid-type': { concept: fluidType, support: fluidTypeSupport },
  'has': { concept: has, support: hasSupport },
  'height-auto': { concept: heightAuto, support: heightAutoSupport },
  'subgrid': { concept: subgrid, support: subgridSupport },
};
