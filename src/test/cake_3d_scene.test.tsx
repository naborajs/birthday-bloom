import { forwardRef, type ReactNode } from "react";
import { act as actRoot, advance, createRoot, extend, type RootState } from "@react-three/fiber";
import { render } from "@testing-library/react";
import { Globals } from "@react-spring/three";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Cake3D } from "@/components/birthday/Cake3D";
import { CAKE_OPTIONS, type Phase } from "@/components/birthday/CakeTypes";

// jsdom has no WebGL. The scene graph is real; only the renderer that would draw it is replaced.
const captured = vi.hoisted(() => ({ scene: null as unknown, gl: null as unknown }));
vi.mock("@react-three/fiber", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@react-three/fiber")>()),
    Canvas: forwardRef<HTMLCanvasElement, { children: ReactNode; gl: unknown }>(({ children, gl }, ref) => {
        captured.scene = children;
        captured.gl = gl;
        return <canvas ref={ref} />;
    }),
}));

const fakeRenderer = (canvas: HTMLCanvasElement) => ({
    domElement: canvas,
    render: vi.fn(),
    dispose: vi.fn(),
    setPixelRatio: vi.fn(),
    setSize: vi.fn(),
    getRenderTarget: vi.fn(() => null),
    setRenderTarget: vi.fn(),
    clear: vi.fn(),
    shadowMap: { enabled: false, type: 0 },
    xr: { enabled: false, isPresenting: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), setAnimationLoop: vi.fn() },
});

let root: ReturnType<typeof createRoot>;
let time = 0;

const show = async (phase: Phase, cake = CAKE_OPTIONS[0]) => {
    const { unmount } = render(<Cake3D cake={cake} phase={phase} />);
    unmount();
    let state!: RootState;
    await actRoot(async () => {
        state = root.render(captured.scene as ReactNode).getState();
    });
    return state.scene;
};
const run = (seconds: number, fps = 60) =>
    actRoot(async () => {
        for (let i = 0; i < Math.round(seconds * fps); i++) advance((time += 1 / fps));
    });
const all = <T extends THREE.Object3D>(scene: THREE.Object3D, test: (object: THREE.Object3D) => boolean) => {
    const found: T[] = [];
    scene.traverse((object) => { if (test(object)) found.push(object as T); });
    return found;
};
const pointLights = (scene: THREE.Object3D) => all<THREE.PointLight>(scene, (o) => (o as THREE.PointLight).isPointLight);
const smoke = (scene: THREE.Object3D) =>
    all<THREE.Mesh>(scene, (o) => ((o as THREE.Mesh).material as THREE.MeshBasicMaterial)?.color?.getHexString?.() === "e0e0e0")[0].parent!;

extend(THREE as unknown as Parameters<typeof extend>[0]);

beforeEach(() => {
    time = 0;
    Globals.assign({ skipAnimation: true });
    const canvas = document.createElement("canvas");
    document.body.append(canvas);
    root = createRoot(canvas).configure({
        gl: fakeRenderer(canvas) as unknown as THREE.WebGLRenderer,
        frameloop: "never",
        size: { width: 800, height: 600, top: 0, left: 0 },
    });
});
afterEach(async () => {
    await actRoot(async () => root.unmount());
    Globals.assign({ skipAnimation: false });
});

describe("Cake3D scene", () => {
    it("keeps the number of lights when the candles go out, so materials are not recompiled", async () => {
        const lit = pointLights(await show("blow-intro")).map((light) => light.intensity);
        const out = pointLights(await show("blowing")).map((light) => light.intensity);
        expect(lit).toHaveLength(out.length);
        expect(lit).toContain(3.2);
        expect(out).toContain(0);
    });

    it.each([60, 120])("moves the smoke at the same speed at %i fps", async (fps) => {
        const scene = await show("blowing");
        const start = smoke(scene).position.y;
        await run(1, fps);
        expect(smoke(scene).position.y - start).toBeCloseTo(0.9, 1);
    });

    it("fades the smoke out, stops it, and starts it again for the next candles", async () => {
        const scene = await show("blowing");
        await run(3);
        const height = smoke(scene).position.y;
        expect(smoke(scene).visible).toBe(false);
        await run(3);
        expect(smoke(scene).position.y).toBe(height);

        await show("blow-intro");
        await run(0.1);
        await show("blowing");
        await run(0.1);
        expect(smoke(scene).visible).toBe(true);
        expect(smoke(scene).position.y).toBeLessThan(height);
    });

    it.each(CAKE_OPTIONS)("draws the drips and rosettes of $id as instances", async (cake) => {
        const scene = await show("blow-intro", cake);
        const instances = all<THREE.InstancedMesh>(scene, (o) => (o as THREE.InstancedMesh).isInstancedMesh);
        const count = (type: string) =>
            instances.filter((mesh) => mesh.geometry.type === type).reduce((sum, mesh) => sum + mesh.count, 0);
        expect(count("CylinderGeometry")).toBeGreaterThanOrEqual(27);
        expect(count("TorusKnotGeometry")).toBe(24 + 16);
        expect(all(scene, (o) => (o as THREE.Mesh).isMesh && !(o as THREE.InstancedMesh).isInstancedMesh
            && (o as THREE.Mesh).geometry.type === "TorusKnotGeometry")).toHaveLength(0);
    });

    it("does not rebuild the knife while it moves", async () => {
        const knife = (scene: THREE.Object3D) =>
            all<THREE.Mesh>(scene, (o) => ((o as THREE.Mesh).material as THREE.MeshPhysicalMaterial)?.color?.getHexString?.() === "2a1810")
                .map((mesh) => mesh.geometry.uuid);
        expect(knife(await show("countdown"))).toEqual([]);
        const entering = knife(await show("knife-enter"));
        expect(entering).toHaveLength(1);
        expect(knife(await show("cutting"))).toEqual(entering);
        expect(knife(await show("quotes"))).toEqual(entering);
    });

    it("lets the browser choose the GPU", async () => {
        await show("blow-intro");
        expect(captured.gl).toMatchObject({ powerPreference: "default" });
    });
});
