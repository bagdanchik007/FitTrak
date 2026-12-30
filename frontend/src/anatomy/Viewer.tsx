// SPDX-License-Identifier: CC-BY-SA-4.0
// Standalone model viewer. See public/anatomy-license.txt.
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const regions: Record<string, RegExp> = {
  chest: /pectoralis major/i,
  anterior: /clavicular part of deltoid/i,
  rear: /spinal part of deltoid/i,
  shoulders: /acromial part of deltoid/i,
  biceps: /biceps brachii|^brachialis/i,
  triceps: /triceps brachii/i,
  forearms:
    /brachioradialis|carpi (ulnaris|radialis)|flexor digitorum superficialis/i,
  traps: /trapezius|rhomboid/i,
  lats: /latissimus/i,
  spine:
    /iliocostalis (lumborum|thoracis)|longissimus thoracis|^spinalis thoracis/i,
  quads: /vastus|rectus femoris/i,
  adductors: /adductor (magnus|longus|brevis|minimus)/i,
  glutes: /gluteus/i,
  hamstrings: /biceps femoris|semitendinosus|semimembranosus/i,
  calves: /soleus|gastrocnemius/i,
  core: /abdominis|abdominal oblique/i,
  hip: /iliacus|psoas major/i,
};
export function identify(concept: string) {
  return Object.keys(regions).find((k) => regions[k].test(concept));
}
type Props = {
  colors: Record<string, string>;
  active: string;
  onSelect: (key: string) => void;
  t: (key: string) => string;
  clip?: string;
  asset?: ArrayBuffer;
  seek?: number;
  speed?: number;
  running?: boolean;
};
type Paint = Pick<Props, "colors" | "active">;
function dispose(obj: T.Object3D) {
  obj.traverse((x) => {
    if (x instanceof T.Mesh) {
      x.geometry.dispose();
      for (const mat of [x.material].flat()) {
        for (const v of Object.values(mat))
          if (v instanceof T.Texture) v.dispose();
        mat.dispose();
      }
    }
  });
}
export default function Viewer({
  colors,
  active,
  onSelect,
  t,
  clip,
  asset,
  seek = 0,
  speed = 1,
  running = true,
}: Props) {
  const node = useRef<HTMLDivElement>(null);
  const [state, set] = useState("loading");
  const actions = useRef<{
    paint: (p: Paint) => void;
    turn: (dir: number) => void;
    zoom: (amount: number) => void;
    jump: (v: number) => void;
  }>();
  const latest = useRef({ colors, active, onSelect, speed, running, seek });
  useEffect(() => {
    latest.current = { colors, active, onSelect, speed, running, seek };
    actions.current?.paint({ colors, active });
  }, [colors, active, onSelect, speed, running, seek]);
  useEffect(() => actions.current?.jump(seek), [seek]);
  useEffect(() => {
    const box = node.current!;
    let alive = true,
      frame = 0,
      model: T.Group | undefined,
      mixer: T.AnimationMixer | undefined,
      length = 0;
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(33, 1, 0.01, 50);
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      set("error");
      return;
    }
    const canvas = renderer.domElement;
    canvas.style.cssText =
      "display:block;width:100%;height:100%;touch-action:none";
    box.append(canvas);
    const controls = new OrbitControls(camera, canvas);
    controls.minDistance = 0.8;
    controls.maxDistance = 7;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    const draw = () => renderer.render(scene, camera);
    const turn = (dir: number) => {
      camera.position.set(0, 0, dir * 4.1);
      controls.target.set(0, 0, 0);
      controls.update();
      draw();
    };
    const resize = () => {
      if (!box.clientHeight || !box.clientWidth) return;
      camera.aspect = box.clientWidth / box.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      renderer.setSize(box.clientWidth, box.clientHeight, false);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    controls.addEventListener("change", draw);
    scene.add(new T.HemisphereLight(0xffffff, 0x897570, 1.55));
    const light = new T.DirectionalLight(0xfff6ea, 2.1);
    light.position.set(3, 5, 5);
    camera.add(light);
    scene.add(camera);
    const surfaces = new Map<T.Mesh, string>();
    const paint = ({ colors, active }: Paint) => {
      for (const [mesh, key] of surfaces) {
        const m = mesh.material as T.MeshStandardMaterial;
        m.color.set(colors[key] ?? "#817875");
        m.emissive.set(key && active === key ? "#502707" : "#000000");
        m.transparent = !!active && key !== active;
        m.opacity = m.transparent ? 0.32 : 1;
        m.depthWrite = !m.transparent;
      }
      draw();
    };
    const ray = new T.Raycaster();
    let start = [0, 0];
    canvas.onpointerdown = (e) => {
      start = [e.clientX, e.clientY];
    };
    canvas.onpointerup = (e) => {
      if (
        !model ||
        clip ||
        Math.hypot(start[0] - e.clientX, start[1] - e.clientY) > 5
      )
        return;
      const b = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - b.left) / b.width) * 2 - 1,
          1 - ((e.clientY - b.top) / b.height) * 2,
        ),
        camera,
      );
      for (const hit of ray.intersectObject(model, true)) {
        const key = surfaces.get(hit.object as T.Mesh);
        if (key) {
          latest.current.onSelect(key);
          break;
        }
      }
    };
    const jump = (v: number) => {
      mixer?.setTime(v * length);
      draw();
    };
    actions.current = {
      paint,
      turn,
      zoom: (f) => {
        const target = controls.target;
        camera.position.sub(target).multiplyScalar(f).add(target);
        controls.update();
        draw();
      },
      jump,
    };
    resize();
    turn(1);
    set("loading");
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    (asset
      ? loader.parseAsync(asset, "")
      : loader.loadAsync(clip?.split("#")[0] ?? "/muscular-2026.glb")
    )
      .then((g) => {
        if (!alive) {
          dispose(g.scene);
          return;
        }
        model = g.scene;
        const bounds = new T.Box3().setFromObject(model);
        const scale = 2 / bounds.getSize(new T.Vector3()).y;
        const container = new T.Group();
        container.scale.setScalar(scale);
        container.position
          .copy(bounds.getCenter(new T.Vector3()))
          .multiplyScalar(-scale);
        container.add(model);
        scene.add(container);
        if (clip) {
          const motion = g.animations.find(
            (a) => a.name === clip.split("#")[1],
          );
          if (!motion) throw Error();
          const framing = g.parser.json.animations.find(
            (a: { name: string }) => a.name === motion.name,
          ).extras;
          if (framing) {
            const [x, y, z] = framing.extent;
            const side = z > 1.17;
            const span = Math.max(
              y + 0.32,
              (Math.hypot(x, z) + 0.19) / camera.aspect,
            );
            const fit = 2 / Math.max(1.48, span);
            container.scale.setScalar(fit);
            container.position.fromArray(framing.center).multiplyScalar(-fit);
            camera.position.set(
              side ? 3.9 : 2.55,
              side ? 1.14 : 0.64,
              side ? 1.22 : 3.26,
            );
            controls.update();
          }
          model.traverse((o) => {
            if (o instanceof T.SkinnedMesh) o.frustumCulled = false;
          });

          length = motion.duration;
          mixer = new T.AnimationMixer(model);
          mixer.clipAction(motion).play();
          jump(latest.current.seek);
          let last = performance.now();
          const tick = (now: number) => {
            if (latest.current.running && !document.hidden) {
              mixer!.update(
                Math.min(0.05, (now - last) / 1000) * latest.current.speed,
              );
              draw();
            }
            last = now;
            frame = requestAnimationFrame(tick);
          };
          frame = requestAnimationFrame(tick);
        } else {
          model.traverse((o) => {
            if (o instanceof T.Mesh) {
              const key =
                identify(
                  o.userData.concept ?? o.parent?.userData.concept ?? "",
                ) ?? "";
              surfaces.set(o, key);
              o.material.dispose();
              o.material = new T.MeshStandardMaterial({
                roughness: 0.72,
                side: T.DoubleSide,
              });
            }
          });
          if (![...surfaces.values()].some(Boolean)) throw Error();
          paint(latest.current);
        }
        canvas.dataset.ready = "true";
        set("ready");
      })
      .catch(() => {
        if (alive) set("error");
      });
    return () => {
      alive = false;
      actions.current = undefined;
      observer.disconnect();
      cancelAnimationFrame(frame);
      controls.dispose();
      mixer?.stopAllAction();
      if (model) dispose(model);
      renderer.dispose();
      canvas.remove();
    };
  }, [clip, asset]);
  return (
    <div className="min-w-0">
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-zinc-800 to-neutral-950">
        <div
          ref={node}
          role="img"
          aria-label={t("3D-Ansicht")}
          style={{
            height: asset
              ? "calc(100vh - 106px)"
              : state === "error"
                ? 100
                : "clamp(340px,55vh,620px)",
          }}
        />
        {state !== "ready" && (
          <p
            className="absolute inset-0 grid place-items-center text-white"
            role="status"
          >
            {t(state === "loading" ? "Wird geladen …" : "3D nicht verfügbar")}
          </p>
        )}
      </div>
      {state === "ready" && (
        <div className="row my-2">
          {[1, -1].map((d) => (
            <button
              type="button"
              className="secondary"
              key={d}
              onClick={() => actions.current?.turn(d)}
            >
              {t(d === 1 ? "Vorne" : "Hinten")}
            </button>
          ))}
          {[0.8, 1.25].map((f) => (
            <button
              type="button"
              className="secondary"
              key={f}
              aria-label={t(f < 1 ? "Vergrößern" : "Verkleinern")}
              onClick={() => actions.current?.zoom(f)}
            >
              {f < 1 ? "+" : "−"}
            </button>
          ))}
        </div>
      )}
      {!clip && !asset && (
        <a
          href="/anatomy-license.txt"
          target="_blank"
          rel="noreferrer"
          className="underline text-xs"
        >
          Z-Anatomy · BodyParts3D © DBCLS · CC BY-SA 4.0
        </a>
      )}
    </div>
  );
}
