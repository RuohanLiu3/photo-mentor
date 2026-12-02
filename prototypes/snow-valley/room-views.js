import { Vector3, MathUtils } from "three";

// The overview shows a cutaway of the same cabin the player saw on the map.
export function roomView(site, name, aspect) {
  const narrow = MathUtils.clamp((1.25 - aspect) / 0.75, 0, 1);
  let eye, target, fov;
  if (name === "desk") {
    eye = [1.25, 1.95, 1.9 + 0.52 * narrow];
    target = [-0.08, 1.05, -0.25];
    fov = 39 + 12 * narrow;
  } else if (name === "window") {
    eye = [0.36, 1.91, 1.09];
    target = [-site.width / 2 + 0.1, 1.45, -0.06];
    fov = 43 + 16 * narrow;
  } else {
    target = [-0.04, 1.14, 0];
    const direction = new Vector3(0.56, 0.53, 0.84).normalize();
    fov = 30;
    // Fit a comfortable part of the snow shelf even on portrait devices.
    const subjectWidth = site.width + 2.04;
    const subjectHeight = 6.55;
    const distance =
      Math.max(subjectHeight, subjectWidth / aspect) /
      (2 * Math.tan(MathUtils.degToRad(fov * 0.5)));
    eye = direction
      .multiplyScalar(distance)
      .add(new Vector3(...target))
      .toArray();
  }
  const worldPoint = ([x, y, z]) =>
    new Vector3(site.x + x, site.y + y, site.z + z);
  return { eye: worldPoint(eye), target: worldPoint(target), fov };
}
