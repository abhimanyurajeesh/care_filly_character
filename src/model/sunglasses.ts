/**
 * Cool wayfarer-style sunglasses: dark glossy lenses in black rims, a bridge,
 * short arms reaching back along the head, and a shine on each lens. Parented
 * to the body group, so they move with the body; the lenses hide the eyes.
 */
import * as THREE from "three";
import { EYE } from "./face";
import { bodyZ } from "./geometry";

const GLASSES = Object.freeze({
  /** Gap in front of the shell so the rims never clip into it. */
  standoff: 0.05,
  /** Each lens turns outward a little to follow the shell's curve. */
  turn: 0.2,
  lensWidth: 0.37,
  lensHeight: 0.27,
  /** The bottom edge is narrower than the top (wayfarer shape). */
  bottomInset: 0.035,
  corner: 0.06,
  rim: 0.028,
  depth: 0.03,
});

/** Rounded trapezoid centred on the origin, wider along the top. */
function lensShape(grow = 0): THREE.Shape {
  const w = GLASSES.lensWidth / 2 + grow;
  const h = GLASSES.lensHeight / 2 + grow;
  const b = w - GLASSES.bottomInset;
  const r = GLASSES.corner + grow * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, h);
  shape.lineTo(w - r, h);
  shape.quadraticCurveTo(w, h, w, h - r);
  shape.lineTo(b, -h + r);
  shape.quadraticCurveTo(b, -h, b - r, -h);
  shape.lineTo(-b + r, -h);
  shape.quadraticCurveTo(-b, -h, -b, -h + r);
  shape.lineTo(-w, h - r);
  shape.quadraticCurveTo(-w, h, -w + r, h);
  return shape;
}

export interface Sunglasses {
  group: THREE.Group;
  dispose(): void;
}

/** Build the sunglasses. The caller parents `group` to the body group. */
export function buildSunglasses(): Sunglasses {
  const frame = new THREE.MeshStandardMaterial({ color: "#111114", roughness: 0.35, metalness: 0.2 });
  const lens = new THREE.MeshStandardMaterial({ color: "#1a1530", roughness: 0.08, metalness: 0.55 });
  const shine = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 });

  const extrude = (shape: THREE.Shape, depth: number) =>
    new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.006,
      bevelSegments: 2,
      curveSegments: 10,
    });
  const rimGeometry = extrude(lensShape(GLASSES.rim), GLASSES.depth);
  const lensGeometry = extrude(lensShape(), GLASSES.depth * 0.5);
  const shineGeometry = new THREE.PlaneGeometry(0.05, 0.17);
  const bridgeGeometry = new THREE.BoxGeometry(0.12, 0.035, GLASSES.depth);
  const armGeometry = new THREE.BoxGeometry(0.03, 0.035, 0.42);

  const group = new THREE.Group();
  group.name = "sunglasses";

  const lensCentreZ = bodyZ(EYE.x, EYE.y) + GLASSES.standoff;
  for (const side of [-1, 1] as const) {
    const holder = new THREE.Group();
    holder.position.set(side * EYE.x, EYE.y, lensCentreZ);
    holder.rotation.y = side * GLASSES.turn;

    const rim = new THREE.Mesh(rimGeometry, frame);
    rim.name = side < 0 ? "rimL" : "rimR";
    rim.position.z = -GLASSES.depth;

    const glass = new THREE.Mesh(lensGeometry, lens);
    glass.name = side < 0 ? "lensL" : "lensR";
    glass.position.z = 0.004;

    const glint = new THREE.Mesh(shineGeometry, shine);
    glint.name = side < 0 ? "shineL" : "shineR";
    glint.position.set(-0.07, 0.03, GLASSES.depth * 0.5 + 0.012);
    glint.rotation.z = -0.5;

    const arm = new THREE.Mesh(armGeometry, frame);
    arm.name = side < 0 ? "templeL" : "templeR";
    arm.position.set(side * (GLASSES.lensWidth / 2 + GLASSES.rim), 0.07, -0.22);
    arm.rotation.y = side * 0.35;

    for (const mesh of [rim, glass, arm]) mesh.castShadow = true;
    holder.add(rim, glass, glint, arm);
    group.add(holder);
  }

  const bridge = new THREE.Mesh(bridgeGeometry, frame);
  bridge.name = "bridge";
  bridge.castShadow = true;
  bridge.position.set(0, EYE.y + 0.07, bodyZ(0, EYE.y) + GLASSES.standoff - 0.01);
  group.add(bridge);

  return {
    group,
    dispose() {
      for (const g of [rimGeometry, lensGeometry, shineGeometry, bridgeGeometry, armGeometry])
        g.dispose();
      frame.dispose();
      lens.dispose();
      shine.dispose();
    },
  };
}
