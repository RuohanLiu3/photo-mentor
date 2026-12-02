import { Mesh, PlaneGeometry, ShaderMaterial } from "three";

export function createRoomAtmosphere(dockGroup) {
  const height = 0.28;
  const geometry = new PlaneGeometry(0.16, height);
  geometry.translate(0, height / 2, 0);

  const material = new ShaderMaterial({
    uniforms: { seconds: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vaporUV;

      void main() {
        vaporUV = uv;
        vec4 rim = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        rim.xy += position.xy;
        gl_Position = projectionMatrix * rim;
      }
    `,
    fragmentShader: `
      uniform float seconds;
      varying vec2 vaporUV;

      float wisp(float phase, float offset) {
        float h = vaporUV.y;
        float bend = sin(6.7 * h - seconds * 0.72 + phase);
        float center = 0.5 + offset + bend * (0.035 + h * 0.15);
        float width = 0.046 + 0.11 * h;
        float across = (vaporUV.x - center) / width;
        float envelope = smoothstep(0.0, 0.09, h) * (1.0 - smoothstep(0.34, 1.0, h));
        return exp(-across * across) * envelope;
      }

      void main() {
        float opacity = 0.25 * wisp(0.0, -0.055) + 0.16 * wisp(2.35, 0.055);
        gl_FragColor = vec4(0.93, 0.86, 0.75, opacity);
        #include <colorspace_fragment>
      }
    `,
  });

  const steam = new Mesh(geometry, material);
  steam.name = "码头教室 · 杯口热气";
  steam.position.set(0.66, 0.97, -0.46);
  dockGroup.add(steam);

  return function updateDockSteam(seconds) {
    material.uniforms.seconds.value = seconds;
  };
}
