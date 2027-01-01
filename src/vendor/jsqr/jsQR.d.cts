// Types for the one call the site makes. jsQR is by Cosmo Wolfe, Apache-2.0,
// see LICENSE and https://github.com/cozmo/jsQR. The file is a .cjs because this
// package is "type": "module", which would hide the UMD build's export.
declare function jsQR(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: { inversionAttempts?: "dontInvert" },
): { data: string } | null;
export = jsQR;
