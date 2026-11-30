"use client";

// The 3D court. It draws a possession (see lib/possessionSchema.ts): ten players, the ball,
// and the floor, from one of three cameras. It never decides where anyone is. It asks the
// possession, the same data the 2D court is built from, so the two always agree.
//
// World: 1 unit is 1 foot. X runs across the floor (0 is the middle), Z is the distance out
// from the baseline, Y is up. X is flipped from the 2D diagram on purpose: the diagram is drawn
// with the basket at the bottom, so a player's right hand is on the left of the page. Flipping
// X keeps left and right true when you stand on the floor and look at the rim.

import { Canvas, useFrame } from "@react-three/fiber";
import { Component, useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { ballAt, COURT, positionAt, type Possession } from "@/lib/possession";

export type CameraMode = "broadcast" | "behind" | "eyes";

export type Tap = { id: string; label: string; on: () => void; active?: boolean };

const ORANGE = "#F4942A";
const LINE = "#6B7280";
const HALF = COURT.width / 2;
const wx = (x: number) => HALF - x;
const RIM = new THREE.Vector3(wx(COURT.rim.x), 10, COURT.rim.y);
const toWorld = (p: { x: number; y: number }, h = 0) => new THREE.Vector3(wx(p.x), h, p.y);

// ---------- the floor ----------

function linePoints(points: [number, number][]) {
  return new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, 0.02, z)));
}
const arc = (cx: number, cz: number, r: number, from: number, to: number, n = 48): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r];
  });

function Floor() {
  const lines = useMemo(() => {
    const rimZ = COURT.rim.y;
    // the corner three is a straight line 3 ft from the sideline, then the arc takes over
    const cornerX = HALF - 3;
    const meet = Math.acos(cornerX / 23.75);
    return [
      linePoints([[-HALF, COURT.halfCourt], [-HALF, 0], [HALF, 0], [HALF, COURT.halfCourt]]), // sidelines and baseline
      linePoints([[-8, 0], [-8, 19], [8, 19], [8, 0]]), // the lane
      linePoints(arc(0, 19, 6, 0, Math.PI * 2)), // free-throw circle
      linePoints([[-cornerX, 0], ...arc(0, rimZ, 23.75, Math.PI - meet, meet), [cornerX, 0]] as [number, number][]), // 3-point line
    ];
  }, []);
  const material = useMemo(() => new THREE.LineBasicMaterial({ color: LINE }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 20]}>
        <planeGeometry args={[90, 80]} />
        <meshBasicMaterial color="#0D1016" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, COURT.halfCourt / 2]}>
        <planeGeometry args={[COURT.width, COURT.halfCourt]} />
        <meshBasicMaterial color="#141922" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 9.5]}>
        <planeGeometry args={[16, 19]} />
        <meshBasicMaterial color={ORANGE} transparent opacity={0.12} />
      </mesh>
      {lines.map((g, i) => (
        <primitive key={i} object={new THREE.Line(g, material)} />
      ))}
      {/* backboard and rim */}
      <mesh position={[0, 11.5, 4]}>
        <boxGeometry args={[6, 3.5, 0.12]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.22} />
      </mesh>
      <mesh position={[RIM.x, RIM.y, RIM.z]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.75, 0.07, 8, 28]} />
        <meshBasicMaterial color={ORANGE} />
      </mesh>
      <mesh position={[0, 5, 2.4]}>
        <cylinderGeometry args={[0.18, 0.18, 10, 8]} />
        <meshBasicMaterial color="#2A303B" />
      </mesh>
    </group>
  );
}

// ---------- players ----------

// A round badge with the player's number, drawn once on a small canvas. No web font is fetched.
function badge(text: string, fill: string, ink: string, ring: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.beginPath();
  g.arc(64, 64, 54, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = 9;
  g.strokeStyle = ring;
  g.stroke();
  g.fillStyle = ink;
  g.font = `800 ${text.length > 1 ? 54 : 74}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 64, 69);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Player({ id, team, you, close, possession, beat }: { id: string; team: "offense" | "defense"; you: boolean; close: boolean; possession: Possession; beat: RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.MeshStandardMaterial>(null);
  const tag = useRef<THREE.SpriteMaterial>(null);
  const offense = team === "offense";
  const map = useMemo(
    () => (offense ? badge(you ? "You" : id, ORANGE, "#0A0A0A", "#0A0A0A") : badge("X", "#0D1016", "#FFFFFF", "#C9CED8")),
    [id, offense, you],
  );
  useFrame(({ camera }) => {
    const p = positionAt(possession, id, beat.current ?? 0);
    group.current?.position.set(wx(p.x), 0, p.y);
    // through your own eyes, a defender right on top of you turns see-through so you can still read the floor
    const near = close ? Math.hypot(camera.position.x - wx(p.x), camera.position.z - p.y) : 99;
    const o = near < 4 ? 0.38 : near < 9 ? 0.38 + ((near - 4) / 5) * 0.62 : 1;
    if (body.current) body.current.opacity = o;
    if (tag.current) tag.current.opacity = Math.max(o, 0.8);
  });
  return (
    <group ref={group}>
      {/* a soft shadow, so it is clear where each player's feet are */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1.35, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, 2.9, 0]}>
        <capsuleGeometry args={[0.9, 4, 6, 14]} />
        <meshStandardMaterial ref={body} color={offense ? ORANGE : "#8D96A6"} roughness={0.75} transparent />
      </mesh>
      <sprite position={[0, 7.4, 0]} scale={[2.3, 2.3, 1]}>
        <spriteMaterial ref={tag} map={map} depthTest={false} transparent />
      </sprite>
    </group>
  );
}

function Ball({ possession, beat }: { possession: Possession; beat: RefObject<number> }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const t = beat.current ?? 0;
    const b = ballAt(possession, t);
    let h = 3.3;
    let x = b.x; // in diagram feet until the end
    let z = b.y;
    if (b.holder === null) {
      // in the air: a pass gets a little arc, and a pass that lands at the rim is a lob
      const pass = possession.ball.passes.find((p) => t >= p.leave && t < p.arrive)!;
      const u = (t - pass.leave) / (pass.arrive - pass.leave || 1);
      const end = positionAt(possession, pass.to, pass.arrive);
      const lob = Math.hypot(end.x - COURT.rim.x, end.y - COURT.rim.y) < 6;
      h = 3.6 + Math.sin(Math.PI * u) * (lob ? 7 : 1.4) + (lob ? u * 4 : 0);
    } else {
      // held a step toward the rim, on the side the 2D court draws it
      const dx = COURT.rim.x - b.x;
      const dz = COURT.rim.y - b.y;
      const d = Math.hypot(dx, dz) || 1;
      x += (dx / d) * 1.1;
      z += (dz / d) * 1.1;
    }
    mesh.current?.position.set(wx(x), h, z);
  });
  return (
    <mesh ref={mesh}>
      <sphereGeometry args={[0.42, 20, 20]} />
      <meshStandardMaterial color="#E8762C" roughness={0.6} />
    </mesh>
  );
}

// ---------- places to tap ----------

function TapSpot({ at, tap }: { at: () => THREE.Vector3; tap: Tap }) {
  const ring = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    group.current?.position.copy(at());
    const s = tap.active ? 1.15 : 1 + 0.14 * Math.sin(clock.elapsedTime * 3.2);
    ring.current?.scale.set(s, s, 1);
  });
  return (
    <group ref={group}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[1.7, 2.15, 40]} />
        <meshBasicMaterial color={tap.active ? "#FFFFFF" : ORANGE} transparent opacity={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* a tall invisible column, so a tap anywhere on the player counts */}
      <mesh
        position={[0, 4, 0]}
        onClick={(e) => {
          e.stopPropagation();
          tap.on();
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <cylinderGeometry args={[2.6, 2.6, 8.5, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------- cameras ----------

function Rig({ mode, possession, beat }: { mode: CameraMode; possession: Possession; beat: RefObject<number> }) {
  const look = useRef(new THREE.Vector3(0, 3, 17));
  const started = useRef(false);
  useFrame(({ camera }, dt) => {
    const me = toWorld(positionAt(possession, "1", beat.current ?? 0));
    const away = new THREE.Vector3(me.x - RIM.x, 0, me.z - RIM.z).normalize(); // from the rim out toward you
    let pos: THREE.Vector3;
    let at: THREE.Vector3;
    let fov = 38;
    if (mode === "broadcast") {
      pos = new THREE.Vector3(-58, 34, 22);
      at = new THREE.Vector3(2, 0, 22);
      fov = 40;
    } else if (mode === "behind") {
      pos = me.clone().addScaledVector(away, 17).setY(14);
      at = new THREE.Vector3((me.x + RIM.x) / 2, 5, (me.z + RIM.z) / 2);
      fov = 50;
    } else {
      pos = me.clone().addScaledVector(away, 0.6).setY(6);
      at = new THREE.Vector3(RIM.x, 4, RIM.z);
      fov = 78;
    }
    // ease to the new spot, or jump there on the very first frame
    const k = started.current ? 1 - Math.exp(-dt * 5) : 1;
    started.current = true;
    camera.position.lerp(pos, k);
    look.current.lerp(at, k);
    camera.lookAt(look.current);
    const cam = camera as THREE.PerspectiveCamera;
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov += (fov - cam.fov) * k;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

// ---------- the scene ----------

function Scene({ possession, beat, mode, taps }: Props) {
  const here = (id: string) => () => toWorld(positionAt(possession, id, beat.current ?? 0));
  return (
    <>
      <color attach="background" args={["#0D1016"]} />
      <ambientLight intensity={1.5} />
      <directionalLight position={[-12, 30, 28]} intensity={1.6} />
      <Rig mode={mode} possession={possession} beat={beat} />
      <Floor />
      {possession.players.map((p) =>
        // through your own eyes you do not see yourself
        mode === "eyes" && p.id === "1" ? null : <Player key={p.id} id={p.id} team={p.team} you={p.id === "1"} close={mode === "eyes"} possession={possession} beat={beat} />,
      )}
      <Ball possession={possession} beat={beat} />
      {(taps ?? []).map((t) => (
        <TapSpot key={t.id} tap={t} at={t.id === "rim" ? () => new THREE.Vector3(RIM.x, 0, RIM.z) : here(t.id)} />
      ))}
    </>
  );
}

type Props = {
  possession: Possession;
  beat: RefObject<number>; // where the play is, in beats. The lab moves this.
  mode: CameraMode;
  taps?: Tap[] | null; // places the athlete can tap, when the play is frozen
};

// If the phone cannot do 3D, say so plainly and let the lab fall back to the 2D court.
class Guard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Court3D({ onFail, label, ...props }: Props & { onFail: () => void; label: string }) {
  return (
    <Guard onFail={onFail}>
      <div className="aspect-[532/384] w-full" role="img" aria-label={label}>
        <Canvas dpr={[1, 2]} camera={{ fov: 40, near: 0.5, far: 300, position: [-58, 34, 22] }} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <Scene {...props} />
        </Canvas>
      </div>
    </Guard>
  );
}
