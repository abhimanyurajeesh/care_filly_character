import * as THREE from "three";
import { afterAll, describe, expect, it } from "vitest";
import { createPose } from "@/core/types";
import { FillyModel } from "./FillyModel";
import { disposeFillyGeometryCache } from "./geometry";

function worldBox(obj: THREE.Object3D): THREE.Box3 {
  obj.updateWorldMatrix(true, true);
  return new THREE.Box3().setFromObject(obj);
}

describe("sunglasses", () => {
  afterAll(() => disposeFillyGeometryCache());

  it("are absent by default", () => {
    const model = new FillyModel();
    expect(model.parts.glasses).toBeUndefined();
    expect(model.getObjectByName("sunglasses")).toBeUndefined();
    model.dispose();
  });

  it("sit on the body with a lens over each eye", () => {
    const model = new FillyModel({ glasses: "sunglasses" });
    const glasses = model.parts.glasses!;
    expect(glasses).toBeInstanceOf(THREE.Group);
    expect(glasses.parent).toBe(model.parts.bodyGroup);
    model.applyPose(createPose(), 0);

    for (const [side, name] of [
      [-1, "lensL"],
      [1, "lensR"],
    ] as const) {
      const lens = worldBox(glasses.getObjectByName(name)!);
      const eyeGroup = side < 0 ? model.parts.eyeL : model.parts.eyeR;
      const ball = worldBox(eyeGroup.getObjectByName("ball")!);
      // The lens spans the eyeball's width...
      expect(lens.min.x).toBeLessThan(ball.min.x);
      expect(lens.max.x).toBeGreaterThan(ball.max.x);
      // ...and a look from the front at the eye's centre meets the lens first.
      const centre = ball.getCenter(new THREE.Vector3());
      const ray = new THREE.Raycaster(
        new THREE.Vector3(centre.x, centre.y, 5),
        new THREE.Vector3(0, 0, -1),
      );
      const [first] = ray.intersectObjects([glasses, eyeGroup], true);
      expect(first.object.name).toBe(name);
    }
    expect(glasses.getObjectByName("bridge")).toBeDefined();
    model.dispose();
  });

  it("can be worn with the hat and stay finite through a pose", () => {
    const model = new FillyModel({ glasses: "sunglasses", hat: "santa" });
    model.applyPose(createPose({ bodyRoll: 0.2, bodyScaleY: 1.1 }), 0);
    const box = worldBox(model.parts.glasses!);
    for (const v of [box.min, box.max]) {
      expect(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)).toBe(true);
    }
    expect(model.parts.hat).toBeDefined();
    model.dispose();
    expect(() => model.dispose()).not.toThrow();
  });
});
