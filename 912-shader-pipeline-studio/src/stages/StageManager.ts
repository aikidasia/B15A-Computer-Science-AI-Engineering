import * as THREE from 'three';
import type {
  DiagnosticCheck,
  StageId,
  Stage1Params,
  Stage2Params,
  Stage3Params,
  Stage4Params,
} from '../types';
import type { Ray2DPoint } from '../inspector2d';

const PEDESTAL_TOP_Y = 0.36;

interface MirrorDef {
  pos: THREE.Vector3;
  halfWidth: number;
  mesh: THREE.Group;
}

export class StageManager {
  public readonly root = new THREE.Group();
  private stageGroups: Record<StageId, THREE.Group>;
  private activeStage: StageId = 'projection';
  private wireframe = false;
  private elapsed = 0;

  // Stage 1: 3D Projection & Wireframe
  public s1: Stage1Params = { fov: 94, skew: 0.42, nearClip: 3.35 };
  private s1SpireGroup = new THREE.Group();
  private s1WireOverlay: THREE.LineSegments[] = [];
  private s1SolidMats: THREE.MeshStandardMaterial[] = [];

  // Stage 2: Z-Buffer & Depth Sorting
  public s2: Stage2Params = { backZ: 0.0, midZ: 0.005, frontZ: 0.01, precisionBits: 8 };
  private s2BackPlate!: THREE.Mesh;
  private s2MidPlate!: THREE.Mesh;
  private s2FrontPlate!: THREE.Mesh;
  private s2GlitchMats: THREE.ShaderMaterial[] = [];
  private s2WireHelpers: THREE.LineSegments[] = [];

  // Stage 3: Surface Normals & Shading
  public s3: Stage3Params = {
    inverted: [true, false, true, false, true, false],
    showArrows: true,
  };
  private s3FaceMeshes: THREE.Mesh[] = [];
  private s3FaceMats: THREE.MeshStandardMaterial[] = [];
  private s3Arrows: THREE.Group[] = [];
  private s3CrystalGroup = new THREE.Group();

  // Stage 4: Single-Bounce Ray Tracing & Reflections
  public s4: Stage4Params = {
    emitterAngle: -26,
    mirrorAAngle: 18,
    mirrorBAngle: -22,
    shadowSoftness: 15,
    rayHitsTarget: false,
  };
  private s4EmitterGroup = new THREE.Group();
  private s4MirrorA!: MirrorDef;
  private s4MirrorB!: MirrorDef;
  private s4TargetMesh!: THREE.Mesh;
  private s4TargetMat!: THREE.MeshStandardMaterial;
  private s4ShadowDecalMat!: THREE.ShaderMaterial;
  private s4RayLines: THREE.Mesh[] = [];
  private s4ImpactDots: THREE.Mesh[] = [];
  public s4RayPoints2D: Ray2DPoint[] = [];
  public readonly s4EmitterPos = new THREE.Vector3(-2.1, PEDESTAL_TOP_Y + 0.72, 1.35);
  public readonly s4MirrorAPos = new THREE.Vector3(-0.35, PEDESTAL_TOP_Y + 0.72, -1.35);
  public readonly s4MirrorBPos = new THREE.Vector3(1.85, PEDESTAL_TOP_Y + 0.72, -0.35);
  public readonly s4TargetPos = new THREE.Vector3(0.45, PEDESTAL_TOP_Y + 0.72, 1.35);

  private allWireframeMaterials: THREE.Material[] = [];

  constructor() {
    this.stageGroups = {
      projection: new THREE.Group(),
      zbuffer: new THREE.Group(),
      normals: new THREE.Group(),
      raytracing: new THREE.Group(),
    };

    for (const key of Object.keys(this.stageGroups) as StageId[]) {
      this.stageGroups[key].visible = false;
      this.root.add(this.stageGroups[key]);
    }

    this.buildStage1();
    this.buildStage2();
    this.buildStage3();
    this.buildStage4();

    this.setStage('projection');
  }

  private registerMat(mat: THREE.Material): void {
    this.allWireframeMaterials.push(mat);
  }

  private buildStage1(): void {
    const g = this.stageGroups.projection;
    this.s1SpireGroup.position.set(0, PEDESTAL_TOP_Y, 0);
    g.add(this.s1SpireGroup);

    const blocks: Array<{ pos: [number, number, number]; size: [number, number, number]; color: number; emissive?: number }> = [
      { pos: [0, 0.30, 0], size: [2.1, 0.6, 2.1], color: 0x1e293b },
      { pos: [0, 0.85, 0], size: [1.55, 0.55, 1.55], color: 0x0f766e },
      { pos: [0, 1.48, 0], size: [1.05, 0.75, 1.05], color: 0x0284c7 },
      { pos: [-1.1, 0.65, 0.6], size: [0.48, 1.3, 0.48], color: 0x334155 },
      { pos: [1.1, 0.65, -0.6], size: [0.48, 1.3, 0.48], color: 0x334155 },
    ];

    for (const b of blocks) {
      const geo = new THREE.BoxGeometry(b.size[0], b.size[1], b.size[2], 2, 2, 2);
      const mat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.34,
        metalness: 0.28,
        emissive: b.emissive ?? 0x000000,
        emissiveIntensity: 0.25,
      });
      this.s1SolidMats.push(mat);
      this.registerMat(mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(...b.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.s1SpireGroup.add(mesh);

      const wireGeo = new THREE.EdgesGeometry(geo);
      const wireMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 });
      const wire = new THREE.LineSegments(wireGeo, wireMat);
      mesh.add(wire);
      this.s1WireOverlay.push(wire);
    }

    // Faceted crystal crown at top
    const crownGeo = new THREE.OctahedronGeometry(0.62, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.45,
      roughness: 0.18,
      metalness: 0.55,
      flatShading: true,
    });
    this.s1SolidMats.push(crownMat);
    this.registerMat(crownMat);
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.set(0, 2.38, 0);
    crown.castShadow = true;
    crown.name = 'Stage1Crown';
    this.s1SpireGroup.add(crown);

    const crownWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(crownGeo),
      new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 }),
    );
    crown.add(crownWire);
    this.s1WireOverlay.push(crownWire);
  }

  private makeZFightMaterial(baseHex: number, seed: number): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(baseHex) },
        uTime: { value: 0 },
        uGlitch: { value: 1.0 },
        uSeed: { value: seed },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        uniform float uGlitch;
        uniform float uSeed;
        varying vec2 vUv;
        varying vec3 vNormal;
        void main() {
          // Subtle studio lighting
          float light = 0.65 + 0.35 * abs(vNormal.z);
          vec3 col = uColor * light;

          // Border frame accent
          float edge = step(0.06, vUv.x) * step(0.06, vUv.y) * step(vUv.x, 0.94) * step(vUv.y, 0.94);
          col = mix(col * 1.45, col, edge);

          // Simulated Z-fighting diagonal interference stripes when uGlitch > 0
          float wave = sin((vUv.x * 26.0 + vUv.y * 19.0) + uTime * 18.0 + uSeed * 4.2);
          float band = step(0.15, wave);
          vec3 glitchColor = mix(vec3(0.96, 0.25, 0.37), vec3(0.98, 0.75, 0.14), band);
          float mixAmt = uGlitch * (0.45 + 0.45 * step(0.0, sin(vUv.y * 44.0 - uTime * 24.0 + uSeed)));
          col = mix(col, glitchColor, mixAmt);

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
  }

  private buildStage2(): void {
    const g = this.stageGroups.zbuffer;

    // Backing voxel monolith slab
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.35,
    });
    this.registerMat(slabMat);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.35, 0.55), slabMat);
    slab.position.set(0, PEDESTAL_TOP_Y + 1.18, -0.35);
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    // 3 Overlapping Emblem Plates on front (+Z face of slab)
    const mBack = this.makeZFightMaterial(0x0284c7, 1.0);
    const mMid = this.makeZFightMaterial(0xf59e0b, 2.3);
    const mFront = this.makeZFightMaterial(0x10b981, 3.7);
    this.s2GlitchMats.push(mBack, mMid, mFront);

    this.s2BackPlate = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.75), mBack);
    this.s2MidPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.25), mMid);
    this.s2FrontPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.10, 0.78), mFront);

    const plates = [this.s2BackPlate, this.s2MidPlate, this.s2FrontPlate];
    for (const p of plates) {
      p.position.set(0, PEDESTAL_TOP_Y + 1.18, 0.0);
      g.add(p);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(p.geometry),
        new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.85 }),
      );
      p.add(wire);
      this.s2WireHelpers.push(wire);
    }
  }

  private buildStage3(): void {
    const g = this.stageGroups.normals;
    this.s3CrystalGroup.position.set(0, PEDESTAL_TOP_Y + 1.22, 0);
    g.add(this.s3CrystalGroup);

    // Inner dark core so inverted faces visibly show dark interior contrast
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8, metalness: 0.1 });
    this.registerMat(coreMat);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 1.72, 6), coreMat);
    this.s3CrystalGroup.add(core);

    const faceColors = [0x22d3ee, 0x38bdf8, 0x10b981, 0x34d399, 0xf59e0b, 0x818cf8];
    const radius = 1.25;
    const faceW = 1.22;
    const faceH = 1.78;

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const mat = new THREE.MeshStandardMaterial({
        color: faceColors[i],
        roughness: 0.28,
        metalness: 0.25,
        side: THREE.DoubleSide,
      });
      this.s3FaceMats.push(mat);
      this.registerMat(mat);

      const panelGeo = new THREE.PlaneGeometry(faceW, faceH);
      const panel = new THREE.Mesh(panelGeo, mat);
      panel.position.set(Math.sin(ang) * radius, 0, Math.cos(ang) * radius);
      panel.rotation.y = ang;
      panel.userData = { stage3FaceIndex: i };
      panel.castShadow = true;
      panel.receiveShadow = true;
      this.s3CrystalGroup.add(panel);
      this.s3FaceMeshes.push(panel);

      // Subtle border wireframe on each face
      const edge = new THREE.LineSegments(
        new THREE.EdgesGeometry(panelGeo),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }),
      );
      panel.add(edge);

      // Visible Normal Vector Arrow (shaft + cone) attached to face center
      const arrowGroup = new THREE.Group();
      const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.56, 8);
      shaftGeo.rotateX(Math.PI / 2);
      shaftGeo.translate(0, 0, 0.28);
      const tipGeo = new THREE.ConeGeometry(0.09, 0.22, 10);
      tipGeo.rotateX(Math.PI / 2);
      tipGeo.translate(0, 0, 0.62);

      const arrowMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.7,
        roughness: 0.25,
      });
      const shaft = new THREE.Mesh(shaftGeo, arrowMat);
      const tip = new THREE.Mesh(tipGeo, arrowMat);
      arrowGroup.add(shaft, tip);
      arrowGroup.userData = { arrowMat };
      panel.add(arrowGroup);
      this.s3Arrows.push(arrowGroup);
    }

    // Top cap
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.5 });
    this.registerMat(capMat);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.14, 6), capMat);
    cap.position.y = 0.96;
    cap.rotation.y = Math.PI / 6;
    this.s3CrystalGroup.add(cap);
  }

  private buildStage4(): void {
    const g = this.stageGroups.raytracing;

    // Glossy Emitter Turret
    this.s4EmitterGroup.position.copy(this.s4EmitterPos);
    const emitterBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.34, 0.56, 16),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.25 }),
    );
    const emitterLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      }),
    );
    emitterLens.rotation.z = -Math.PI / 2;
    emitterLens.position.x = 0.24;
    this.s4EmitterGroup.add(emitterBody, emitterLens);
    g.add(this.s4EmitterGroup);

    // Helper to build sleek Mirror Panel
    const makeMirror = (pos: THREE.Vector3, accent: number): MirrorDef => {
      const grp = new THREE.Group();
      grp.position.copy(pos);
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.95, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 }),
      );
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.30, 0.84, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          emissive: accent,
          emissiveIntensity: 0.22,
          metalness: 0.92,
          roughness: 0.08,
        }),
      );
      frame.castShadow = true;
      grp.add(frame, glass);
      g.add(grp);
      return { pos: pos.clone(), halfWidth: 0.72, mesh: grp };
    };

    this.s4MirrorA = makeMirror(this.s4MirrorAPos, 0x22d3ee);
    this.s4MirrorB = makeMirror(this.s4MirrorBPos, 0x38bdf8);

    // Glossy Crystal Core Target
    this.s4TargetMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x10b981,
      emissiveIntensity: 0.12,
      roughness: 0.14,
      metalness: 0.55,
      flatShading: true,
    });
    this.registerMat(this.s4TargetMat);
    this.s4TargetMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), this.s4TargetMat);
    this.s4TargetMesh.position.copy(this.s4TargetPos);
    this.s4TargetMesh.castShadow = true;
    g.add(this.s4TargetMesh);

    // Soft Shadow Studio Decal beneath Crystal Core (driven by shadowSoftness!)
    this.s4ShadowDecalMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uSoftness: { value: 0.15 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uSoftness;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float inner = mix(0.58, 0.10, uSoftness);
          float outer = mix(0.64, 1.0, uSoftness);
          float alpha = (1.0 - smoothstep(inner, outer, d)) * mix(0.88, 0.46, uSoftness);
          gl_FragColor = vec4(0.02, 0.03, 0.07, alpha);
        }
      `,
    });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), this.s4ShadowDecalMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(this.s4TargetPos.x + 0.25, PEDESTAL_TOP_Y + 0.015, this.s4TargetPos.z + 0.18);
    g.add(shadowPlane);

    // Pre-allocated Ray Beams (3 segments max: incident, bounce 1, bounce 2)
    const beamColors = [0x22d3ee, 0xf59e0b, 0x10b981];
    for (let i = 0; i < 3; i++) {
      const beamGeo = new THREE.CylinderGeometry(0.038, 0.038, 1.0, 8);
      beamGeo.rotateX(Math.PI / 2);
      const beamMat = new THREE.MeshStandardMaterial({
        color: beamColors[i],
        emissive: beamColors[i],
        emissiveIntensity: 1.6,
        roughness: 0.2,
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.visible = false;
      g.add(beam);
      this.s4RayLines.push(beam);

      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: beamColors[i], emissiveIntensity: 1.8 }),
      );
      dot.visible = false;
      g.add(dot);
      this.s4ImpactDots.push(dot);
    }
  }

  public setStage(stage: StageId): void {
    this.activeStage = stage;
    for (const key of Object.keys(this.stageGroups) as StageId[]) {
      this.stageGroups[key].visible = key === stage;
    }
    this.applyStageState();
  }

  public getStage(): StageId {
    return this.activeStage;
  }

  public setWireframe(enabled: boolean): void {
    this.wireframe = enabled;
    for (const mat of this.allWireframeMaterials) {
      if ('wireframe' in mat) {
        (mat as THREE.MeshStandardMaterial).wireframe = enabled;
      }
    }
    for (const w of this.s1WireOverlay) {
      (w.material as THREE.LineBasicMaterial).opacity = enabled ? 0.95 : 0.45;
    }
    for (const w of this.s2WireHelpers) {
      w.visible = enabled;
    }
  }

  public getStage3Pickables(): THREE.Mesh[] {
    return this.activeStage === 'normals' ? this.s3FaceMeshes : [];
  }

  public flipStage3Face(index: number): boolean {
    if (index < 0 || index >= this.s3.inverted.length) return false;
    this.s3.inverted[index] = !this.s3.inverted[index];
    this.applyStageState();
    return !this.s3.inverted[index];
  }

  public applyStageState(camera?: THREE.PerspectiveCamera): void {
    // Stage 1: Apply shear/skew + camera FOV/nearClip
    const m = new THREE.Matrix4().makeShear(0, 0, this.s1.skew, 0, 0, 0);
    this.s1SpireGroup.matrixAutoUpdate = false;
    this.s1SpireGroup.matrix.compose(
      new THREE.Vector3(0, PEDESTAL_TOP_Y, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(1, 1, 1),
    );
    this.s1SpireGroup.matrix.multiply(m);

    if (camera) {
      if (this.activeStage === 'projection') {
        camera.fov = this.s1.fov;
        camera.near = this.s1.nearClip;
      } else {
        camera.fov = 48;
        camera.near = 0.15;
      }
      camera.updateProjectionMatrix();
    }

    // Stage 2: Apply Z positions & compute Z-fighting intensity
    this.s2BackPlate.position.z = this.s2.backZ;
    this.s2MidPlate.position.z = this.s2.midZ;
    this.s2FrontPlate.position.z = this.s2.frontZ;

    const gap1 = this.s2.midZ - this.s2.backZ;
    const gap2 = this.s2.frontZ - this.s2.midZ;
    const precPenalty = this.s2.precisionBits === 24 ? 0 : this.s2.precisionBits === 16 ? 0.42 : 0.85;
    const overlap1 = gap1 < 0.08 ? 1.0 : 0.0;
    const overlap2 = gap2 < 0.08 ? 1.0 : 0.0;

    this.s2GlitchMats[0].uniforms.uGlitch.value = Math.max(overlap1, precPenalty);
    this.s2GlitchMats[1].uniforms.uGlitch.value = Math.max(overlap1, overlap2, precPenalty);
    this.s2GlitchMats[2].uniforms.uGlitch.value = Math.max(overlap2, precPenalty);

    // Stage 3: Update face shading & normal arrows
    const baseColors = [0x22d3ee, 0x38bdf8, 0x10b981, 0x34d399, 0xf59e0b, 0x818cf8];
    for (let i = 0; i < 6; i++) {
      const inv = this.s3.inverted[i];
      const mat = this.s3FaceMats[i];
      if (inv) {
        mat.color.setHex(0x161925);
        mat.emissive.setHex(0x4c0519);
        mat.emissiveIntensity = 0.45;
      } else {
        mat.color.setHex(baseColors[i]);
        mat.emissive.setHex(baseColors[i]);
        mat.emissiveIntensity = 0.22;
      }

      const arrow = this.s3Arrows[i];
      arrow.visible = this.s3.showArrows;
      arrow.scale.z = inv ? -0.85 : 1.0;
      const aMat = arrow.userData.arrowMat as THREE.MeshStandardMaterial;
      aMat.color.setHex(inv ? 0xf43f5e : 0x10b981);
      aMat.emissive.setHex(inv ? 0xf43f5e : 0x10b981);
    }

    // Stage 4: Update emitter, mirrors, soft shadow, and trace real 2D/3D ray bounces
    this.updateRayTracing();
  }

  private updateRayTracing(): void {
    const emitRad = (this.s4.emitterAngle * Math.PI) / 180;
    this.s4EmitterGroup.rotation.y = -emitRad;
    this.s4MirrorA.mesh.rotation.y = -(this.s4.mirrorAAngle * Math.PI) / 180;
    this.s4MirrorB.mesh.rotation.y = -(this.s4.mirrorBAngle * Math.PI) / 180;
    this.s4ShadowDecalMat.uniforms.uSoftness.value = this.s4.shadowSoftness / 100;

    // 2D XZ ray tracing with exact segment intersection and reflection R = I - 2(I·N)N
    const y = this.s4EmitterPos.y;
    let ox = this.s4EmitterPos.x;
    let oz = this.s4EmitterPos.z;
    // Base direction points toward +X, -Z (approx -42 deg) adjusted by emitterAngle
    const baseDirRad = -0.78 + emitRad;
    let dx = Math.cos(baseDirRad);
    let dz = Math.sin(baseDirRad);

    const mirrors = [
      { pos: this.s4MirrorAPos, rad: (this.s4.mirrorAAngle * Math.PI) / 180, half: this.s4MirrorA.halfWidth },
      { pos: this.s4MirrorBPos, rad: (this.s4.mirrorBAngle * Math.PI) / 180, half: this.s4MirrorB.halfWidth },
    ];

    const pts: Ray2DPoint[] = [{ x: ox, z: oz }];
    let hitTarget = false;
    let lastMirrorIdx = -1;

    for (let bounce = 0; bounce < 3; bounce++) {
      let bestT = 8.0;
      let hitType: 'none' | 'mirror' | 'target' = 'none';
      let hitMirrorIdx = -1;
      let hitNx = 0;
      let hitNz = 0;

      // Check Crystal Target circle (radius 0.52)
      const toTx = this.s4TargetPos.x - ox;
      const toTz = this.s4TargetPos.z - oz;
      const proj = toTx * dx + toTz * dz;
      if (proj > 0.1) {
        const perpSq = toTx * toTx + toTz * toTz - proj * proj;
        const radSq = 0.52 * 0.52;
        if (perpSq <= radSq) {
          const tHit = proj - Math.sqrt(Math.max(0, radSq - perpSq));
          if (tHit > 0.08 && tHit < bestT) {
            bestT = tHit;
            hitType = 'target';
          }
        }
      }

      // Check Mirror segments
      for (let mIdx = 0; mIdx < mirrors.length; mIdx++) {
        if (mIdx === lastMirrorIdx) continue;
        const m = mirrors[mIdx];
        const tx = Math.cos(m.rad);
        const tz = Math.sin(m.rad);
        const ax = m.pos.x - tx * m.half;
        const az = m.pos.z - tz * m.half;
        const bx = m.pos.x + tx * m.half;
        const bz = m.pos.z + tz * m.half;

        const sx = bx - ax;
        const sz = bz - az;
        const denom = dx * sz - dz * sx;
        if (Math.abs(denom) < 1e-5) continue;

        const qpx = ax - ox;
        const qpz = az - oz;
        const t = (qpx * sz - qpz * sx) / denom;
        const u = (qpx * dz - qpz * dx) / denom;
        if (t > 0.08 && t < bestT && u >= 0 && u <= 1) {
          bestT = t;
          hitType = 'mirror';
          hitMirrorIdx = mIdx;
          // Mirror normal perpendicular to segment
          let nx = -tz;
          let nz = tx;
          if (dx * nx + dz * nz > 0) {
            nx = -nx;
            nz = -nz;
          }
          hitNx = nx;
          hitNz = nz;
        }
      }

      const endX = ox + dx * bestT;
      const endZ = oz + dz * bestT;
      pts.push({ x: endX, z: endZ });

      if (hitType === 'target') {
        hitTarget = true;
        break;
      } else if (hitType === 'mirror') {
        const dot = dx * hitNx + dz * hitNz;
        dx = dx - 2 * dot * hitNx;
        dz = dz - 2 * dot * hitNz;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len;
        dz /= len;
        ox = endX;
        oz = endZ;
        lastMirrorIdx = hitMirrorIdx;
      } else {
        break;
      }
    }

    this.s4.rayHitsTarget = hitTarget;
    this.s4RayPoints2D = pts;

    // Update 3D ray beam meshes
    for (let i = 0; i < this.s4RayLines.length; i++) {
      const beam = this.s4RayLines[i];
      const dot = this.s4ImpactDots[i];
      if (i < pts.length - 1) {
        const p0 = new THREE.Vector3(pts[i].x, y, pts[i].z);
        const p1 = new THREE.Vector3(pts[i + 1].x, y, pts[i + 1].z);
        const dist = p0.distanceTo(p1);
        beam.visible = true;
        beam.position.copy(p0).add(p1).multiplyScalar(0.5);
        beam.scale.set(1, 1, Math.max(0.01, dist));
        beam.lookAt(p1);

        dot.visible = true;
        dot.position.copy(p1);
      } else {
        beam.visible = false;
        dot.visible = false;
      }
    }

    // Light up Crystal Target when ray locks on
    if (hitTarget) {
      this.s4TargetMat.color.setHex(0x34d399);
      this.s4TargetMat.emissive.setHex(0x10b981);
      this.s4TargetMat.emissiveIntensity = 1.15;
    } else {
      this.s4TargetMat.color.setHex(0x475569);
      this.s4TargetMat.emissive.setHex(0x10b981);
      this.s4TargetMat.emissiveIntensity = 0.08;
    }
  }

  public getDiagnostics(stage: StageId = this.activeStage): DiagnosticCheck[] {
    if (stage === 'projection') {
      const fovOk = this.s1.fov >= 44 && this.s1.fov <= 56;
      const skewOk = Math.abs(this.s1.skew) <= 0.04;
      const clipOk = this.s1.nearClip <= 0.65;
      return [
        { id: 'fov', label: 'Camera Lens FOV (44°–56°)', ok: fovOk, detail: `${Math.round(this.s1.fov)}°` },
        { id: 'skew', label: 'Vertex Skew Alignment', ok: skewOk, detail: this.s1.skew.toFixed(2) },
        { id: 'clip', label: 'Near Clip Plane (≤ 0.65m)', ok: clipOk, detail: `${this.s1.nearClip.toFixed(2)}m` },
      ];
    }
    if (stage === 'zbuffer') {
      const orderOk = this.s2.backZ < this.s2.midZ && this.s2.midZ < this.s2.frontZ;
      const sepOk = (this.s2.midZ - this.s2.backZ) >= 0.08 && (this.s2.frontZ - this.s2.midZ) >= 0.08;
      const precOk = this.s2.precisionBits === 24;
      return [
        { id: 'order', label: 'Layer Order (Back < Mid < Front)', ok: orderOk, detail: orderOk ? 'SORTED' : 'SWAPPED' },
        { id: 'sep', label: 'Safe Depth Separation (≥ 0.08)', ok: sepOk, detail: sepOk ? 'NO FIGHT' : 'OVERLAP' },
        { id: 'prec', label: '24-Bit Z-Buffer Precision', ok: precOk, detail: `${this.s2.precisionBits}-bit` },
      ];
    }
    if (stage === 'normals') {
      const invCount = this.s3.inverted.filter(Boolean).length;
      return [
        { id: 'n_count', label: 'Outward Surface Normals (6/6)', ok: invCount === 0, detail: `${6 - invCount}/6 OK` },
        { id: 'n_shade', label: 'Smooth Directional Lighting', ok: invCount === 0, detail: invCount === 0 ? 'LIT' : `${invCount} DARK` },
      ];
    }
    const softOk = this.s4.shadowSoftness >= 55;
    return [
      { id: 'ray', label: 'Reflected Ray Hits Crystal Core', ok: this.s4.rayHitsTarget, detail: this.s4.rayHitsTarget ? 'LOCKED' : 'MISSED' },
      { id: 'soft', label: 'Area-Light Soft Shadows (≥ 55%)', ok: softOk, detail: `${Math.round(this.s4.shadowSoftness)}%` },
    ];
  }

  public isStageClean(stage: StageId = this.activeStage): boolean {
    return this.getDiagnostics(stage).every((c) => c.ok);
  }

  public solveStage(stage: StageId = this.activeStage, camera?: THREE.PerspectiveCamera): void {
    if (stage === 'projection') {
      this.s1.fov = 50;
      this.s1.skew = 0.0;
      this.s1.nearClip = 0.25;
    } else if (stage === 'zbuffer') {
      this.s2.backZ = -0.14;
      this.s2.midZ = 0.02;
      this.s2.frontZ = 0.18;
      this.s2.precisionBits = 24;
    } else if (stage === 'normals') {
      this.s3.inverted = [false, false, false, false, false, false];
    } else if (stage === 'raytracing') {
      this.s4.emitterAngle = -10;
      this.s4.mirrorAAngle = 9;
      this.s4.mirrorBAngle = -58;
      this.s4.shadowSoftness = 75;
    }
    this.applyStageState(camera);
  }

  public update(dt: number): void {
    this.elapsed += dt;
    // Animate crown float in Stage 1
    const crown = this.s1SpireGroup.getObjectByName('Stage1Crown');
    if (crown) {
      crown.rotation.y += dt * 0.75;
      crown.position.y = 2.38 + Math.sin(this.elapsed * 2.2) * 0.07;
    }
    // Animate Z-fighting shader clock
    for (const m of this.s2GlitchMats) {
      m.uniforms.uTime.value = this.elapsed;
    }
    // Gentle rotation on Stage 3 crystal
    if (this.activeStage === 'normals') {
      this.s3CrystalGroup.rotation.y += dt * 0.14;
    }
    // Spin Stage 4 target crystal faster when lit
    if (this.activeStage === 'raytracing') {
      this.s4TargetMesh.rotation.y += dt * (this.s4.rayHitsTarget ? 1.8 : 0.4);
    }
  }
}
