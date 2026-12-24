import type { StageId } from './types';

export interface TutorialStep {
  kicker: string;
  title: string;
  body: string;
  vocab: string;
  realWorld: string;
  cta: string;
}

export interface StageBriefing {
  id: StageId;
  shortName: string;
  tag: string;
  title: string;
  goal: string;
  modalTitle: string;
  modalBody: string;
  vocabHtml: string;
  realWorld: string;
}

export interface GlossaryEntry {
  term: string;
  plain: string;
}

export const STAGE_ORDER: StageId[] = ['projection', 'zbuffer', 'normals', 'raytracing'];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    kicker: 'TUTORIAL 1 OF 3 // YOUR GRAPHICS LAB',
    title: 'Welcome, Pipeline Artist!',
    body: 'Every 3D video game or animated movie turns math into pictures 60 times every second. Your job is to inspect the live 3D studio on the right, spot visual glitches, and tune each graphics stage using the 2D Inspector on the left.',
    vocab: '<strong>Graphics Pipeline:</strong> The assembly line inside your computer’s GPU (Graphics Processing Unit) that turns 3D shapes into glowing 2D pixels on your screen.',
    realWorld: 'Real-World Connection: Game studios, Pixar-style animation teams, and VR engineers debug these exact same stages every day.',
    cta: 'Next: Controls →',
  },
  {
    kicker: 'TUTORIAL 2 OF 3 // INSPECT & WIREFRAME',
    title: 'Look Inside the 3D Mesh',
    body: 'Drag anywhere in the 3D viewport to orbit the camera around the studio pedestal, and pinch or scroll to zoom. Click <strong>Wireframe</strong> (or press <strong>W</strong>) anytime to strip away solid paint and see the raw triangles underneath!',
    vocab: '<strong>Wireframe:</strong> An X-ray skeleton view showing only the straight edges connecting 3D corner points (vertices) into triangles.',
    realWorld: 'Real-World Connection: 3D artists toggle Wireframe constantly to check if a character or building has stretched or missing triangles.',
    cta: 'Next: Fixing Glitches →',
  },
  {
    kicker: 'TUTORIAL 3 OF 3 // VERIFY CLEAN FRAMES',
    title: 'Fix Glitches & Render at 60 FPS',
    body: 'Each stage has a live checklist in the left Inspector. Amber badges mean a glitch is still active; Emerald badges mean that check is clean. When every check turns Emerald, press <strong>Verify Pipeline &amp; Render Clean Frame</strong> to clear the stage!',
    vocab: '<strong>60 FPS (Frames Per Second):</strong> The computer draws 60 complete images every second—about 16.6 milliseconds per frame—so motion feels butter-smooth.',
    realWorld: 'Real-World Connection: Fast frame times keep games responsive and prevent motion sickness in 3D simulations.',
    cta: 'Start Stage 1 →',
  },
];

export const STAGE_BRIEFINGS: Record<StageId, StageBriefing> = {
  projection: {
    id: 'projection',
    shortName: '1. Projection',
    tag: 'STAGE 01 // VERTEX PROJECTION',
    title: '3D Projection & Wireframe',
    goal: 'Fix the distorted camera lens, skewed triangles, and near-plane clipping so the voxel spire projects cleanly onto the 2D screen.',
    modalTitle: 'Stage 1: 3D Projection & Wireframe',
    modalBody: 'Your computer screen is flat (2D), so the GPU must project 3D corner points (vertices) through a virtual camera lens onto the flat viewport. Right now the lens is stretched like a fish-eye, the mesh is skewed, and the camera’s Near Clip plane is slicing off the front of the tower!',
    vocabHtml: '<strong>Vertex Projection:</strong> Math that maps a 3D point (X, Y, Z) onto a flat 2D screen. <strong>Field of View (FOV):</strong> How wide the camera lens sees. <strong>Near Clip Plane:</strong> The closest distance the camera will draw before cutting objects off.',
    realWorld: 'Real-World Connection: Camera FOV and projection matrices are used in every 3D game engine, flight simulator, and architectural walkthrough.',
  },
  zbuffer: {
    id: 'zbuffer',
    shortName: '2. Z-Buffer',
    tag: 'STAGE 02 // Z-BUFFER & DEPTH',
    title: 'Z-Buffer & Depth Sorting',
    goal: 'Eliminate Z-fighting flicker by giving each overlapping emblem layer clean depth separation and 24-bit Z-buffer precision.',
    modalTitle: 'Stage 2: Z-Buffer & Depth Sorting',
    modalBody: 'Oh no—the three emblem plates on our studio monument are flickering wildly! Because all three plates sit at nearly the exact same distance from the camera, the GPU cannot tell which triangle is in front. This glitch is called Z-fighting.',
    vocabHtml: '<strong>Z-Buffer (Depth Buffer):</strong> A hidden memory grid that records how far away every pixel is from the camera so closer objects cleanly cover farther ones. <strong>Z-Fighting:</strong> Flickering stripes caused when two surfaces tie for the same depth.',
    realWorld: 'Real-World Connection: Whenever you see flickering posters or roads in a 3D game, you are witnessing Z-fighting—fixed by separating layers or upgrading to a 24-bit depth buffer.',
  },
  normals: {
    id: 'normals',
    shortName: '3. Normals',
    tag: 'STAGE 03 // SURFACE NORMALS',
    title: 'Surface Normals & Shading',
    goal: 'Click the dark, inside-out crystal faces (or use the face buttons) to flip their inverted surface normals outward toward the light.',
    modalTitle: 'Stage 3: Surface Normals & Shading',
    modalBody: 'Half of our voxel crystal looks pitch-dark and inside-out! That happens when a triangle’s Surface Normal arrow points inward instead of outward. The shader compares the normal arrow against the light direction—when it points the wrong way, the face receives zero light.',
    vocabHtml: '<strong>Surface Normal:</strong> An invisible arrow sticking straight out (90°) from a flat triangle to tell the lighting shader which way the surface faces. <strong>Dot Product (N · L):</strong> Measures how directly a normal arrow faces the light.',
    realWorld: 'Real-World Connection: 3D modelers check and recalculate normals in Blender and Maya so characters and buildings shade smoothly instead of turning black.',
  },
  raytracing: {
    id: 'raytracing',
    shortName: '4. Ray Tracing',
    tag: 'STAGE 04 // RAY TRACING',
    title: 'Single-Bounce Ray Tracing',
    goal: 'Aim the studio light beam and two mirror panels so the reflected ray hits the Crystal Core, then soften the shadow radius.',
    modalTitle: 'Stage 4: Ray Tracing & Reflections',
    modalBody: 'Time for the finale! Instead of faking reflections, Ray Tracing shoots mathematical light rays through the 3D scene and bounces them off glossy mirrors using the law of reflection (angle in equals angle out). Tune the emitter, mirrors, and area-light softness to illuminate the Crystal Core!',
    vocabHtml: '<strong>Ray Tracing:</strong> Simulating real light beams traveling and bouncing off reflective surfaces for crisp reflections and realistic shadows. <strong>Soft Shadow:</strong> A smooth, feathered shadow edge created by a wide studio light source instead of a tiny pinprick bulb.',
    realWorld: 'Real-World Connection: Modern GPUs use hardware ray tracing to create lifelike reflections in water, glass, car paint, and animated films.',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Vertex Projection',
    plain: 'Turning 3D corner points (X, Y, Z) into flat 2D pixel positions (X, Y) so a 3D world fits on your flat screen.',
  },
  {
    term: 'Wireframe',
    plain: 'An X-ray view showing only the triangle edges of a 3D model without solid paint or lighting.',
  },
  {
    term: 'Field of View (FOV)',
    plain: 'How wide the virtual camera lens sees, measured in degrees. Too wide stretches edges; 45°–55° looks natural.',
  },
  {
    term: 'Z-Buffer (Depth Buffer)',
    plain: 'A hidden depth map storing how far each pixel is from the camera so closer surfaces hide farther ones.',
  },
  {
    term: 'Z-Fighting',
    plain: 'Flickering stripes that happen when two 3D surfaces sit at the exact same depth and fight over which pixel wins.',
  },
  {
    term: 'Surface Normal',
    plain: 'An invisible arrow sticking straight out of a triangle at 90°. Lighting shaders use it to compute brightness.',
  },
  {
    term: 'Albedo / Texture',
    plain: 'The base color or wrapped 2D image pattern painted onto a 3D surface before lighting and shadows are added.',
  },
  {
    term: 'Ray Tracing',
    plain: 'Tracing simulated rays of light as they bounce off mirrors and glossy objects to render accurate reflections and shadows.',
  },
  {
    term: 'Soft Shadow',
    plain: 'A shadow with a gently blurred edge produced by a wider light source, making scenes look natural and realistic.',
  },
];
