import type { ConceptCard } from './types';

export const CONCEPTS: Record<string, ConceptCard> = {
  dof: {
    id: 'dof',
    title: 'Degrees of Freedom (DOF) & Coordinates',
    badge: 'FUNDAMENTALS',
    summary: 'Each servo motor adds one independent way the robotic arm can bend.',
    plainLanguage:
      'Think of your own arm: your shoulder, elbow, and wrist each bend separately. This robot has 3 rotary joints (θ1, θ2, θ3), giving it 3 Degrees of Freedom on the flat (x, y) workshop grid.',
    formulaHint: 'Base anchored at (0, 0)  •  3 Servos = 3 DOF',
    realWorld:
      'Factory welding arms and surgical robots count their Degrees of Freedom to make sure they can reach around tools without bumping into patients or parts.',
    tryTip:
      'Adjust θ1, θ2, and θ3 — or drag any glowing joint right on the grid — to watch how each motor swings the tip.',
  },
  fk: {
    id: 'fk',
    title: 'Forward Kinematics (FK)',
    badge: 'CORE SKILL',
    summary: 'You pick the joint angles, and geometry tells you where the gripper lands.',
    plainLanguage:
      'In Forward Kinematics, you control each servo angle directly (like steering a crane one hinge at a time). Adding up the x and y reach of Links L1, L2, and L3 gives the exact tip coordinates.',
    formulaHint: 'x = L1·cos(θ1) + L2·cos(θ1+θ2) + L3·cos(θ1+θ2+θ3)',
    realWorld:
      'Engineers use Forward Kinematics every millisecond to verify where a robot hand actually is using angle sensors inside each motor.',
    tryTip:
      'Aim the base (θ1) roughly toward the target first, then bend the elbow (θ2) and wrist (θ3) to fine-tune onto the glowing reticle.',
  },
  workspace: {
    id: 'workspace',
    title: 'Workspace Envelope',
    badge: 'GEOMETRY',
    summary: 'The glowing rings show every point the robot arm can physically reach.',
    plainLanguage:
      'A robot cannot stretch past the sum of its link lengths (Outer Ring, R_max). And if the first link is longer than the other two combined, there is also an Inner Dead Zone (R_min) right around the base that the tip cannot touch!',
    formulaHint: 'R_max = L1 + L2 + L3   |   R_min = max(0, L1 − L2 − L3)',
    realWorld:
      'Before bolting a robot to a factory floor, engineers plot its Workspace Envelope in CAD so every assembly station sits safely inside its reach.',
    tryTip:
      'Toggle the Envelope button anytime to check whether a waypoint is comfortably inside the arm’s reach.',
  },
  singularity: {
    id: 'singularity',
    title: 'Singularities & Dead Zones',
    badge: 'SAFETY',
    summary: 'When links line up straight, the arm loses smooth control in one direction.',
    plainLanguage:
      'Try pushing something with your arm locked completely straight — it feels stiff and awkward! In robotics, a Singularity happens when joints align straight or press against the workspace edge. Motors have to spin wildly just to move sideways.',
    formulaHint: 'Watch for pulsing Amber/Red rings when θ2 ≈ 0° or r ≈ R_max',
    realWorld:
      'Spacecraft robot arms and surgical robots program "singularity avoidance" so motors never overheat or jerk unexpectedly near full stretch.',
    tryTip:
      'Keep a slight bend in your elbow joint (θ2) as you swing past obstacles to stay smooth and conserve battery.',
  },
  ik: {
    id: 'ik',
    title: 'Inverse Kinematics (IK) & Elbow Posture',
    badge: 'AUTOMATION',
    summary: 'You pick the target (x, y) — and the robot solves its own joint angles!',
    plainLanguage:
      'Instead of tuning three sliders by hand, Inverse Kinematics works backward: click or drag where you want the probe to go, and trigonometry calculates θ1, θ2, and θ3 automatically. Often two bends reach the same spot: Elbow-Up or Elbow-Down.',
    formulaHint: 'Target (x, y)  →  IK Solver  →  (θ1, θ2, θ3)',
    realWorld:
      'Modern surgical consoles and 3D-printing arms run Inverse Kinematics hundreds of times per second so operators only guide the tool tip.',
    tryTip:
      'Click or drag anywhere on the grid in IK Mode, and tap Elbow-Up / Elbow-Down to flip the arm around fixtures!',
  },
  efficiency: {
    id: 'efficiency',
    title: 'Energy Efficiency & Motion Planning',
    badge: 'OPTIMIZATION',
    summary: 'Smooth, short servo paths save battery and earn 3-Star Precision Medals.',
    plainLanguage:
      'Every time a motor reverses suddenly or whips across a big angle, it burns extra electrical power. Planning a calm, direct route — and timing sweeps past moving lasers — keeps your battery high.',
    formulaHint: 'Battery Drain ∝ Servo Travel + Jerk + Singularity Penalty',
    realWorld:
      'Warehouse robots and Mars rover arms optimize minimum-energy trajectories to extend battery life and reduce mechanical wear.',
    tryTip:
      'Pause briefly to read each sweeping laser’s rhythm, then glide smoothly through the safe window in one clean motion.',
  },
};

export const CONCEPT_ORDER: string[] = [
  'dof',
  'fk',
  'workspace',
  'singularity',
  'ik',
  'efficiency',
];
