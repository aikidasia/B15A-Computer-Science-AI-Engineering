import { OpsAudio } from './audioManager';
import { CanvasVisualizer } from './canvasVisualizer';
import { CipherShieldEngine } from './gameEngine';
import { UiController } from './uiController';
import { DefenseAction } from './types';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue even if font API rejects
    }
  }

  const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
  if (!canvas) throw new Error('Missing #bg-canvas element');

  const audio = new OpsAudio();
  const visualizer = new CanvasVisualizer(canvas);
  const engine = new CipherShieldEngine();
  new UiController(engine, audio);

  // Wire engine SFX & VFX events
  engine.on('sfx', (name: string) => {
    switch (name) {
      case 'click':
        audio.playClick();
        break;
      case 'alert':
        audio.playAlert();
        break;
      case 'shield':
        audio.playShieldSuccess();
        break;
      case 'banhammer':
        audio.playBanhammer();
        break;
      case 'tls_warning':
        audio.playTlsWarning();
        break;
      case 'badge':
        audio.playBadgeUnlock();
        break;
      case 'breach':
        audio.playBreach();
        break;
    }
  });

  engine.on('vfx', (name: string) => {
    switch (name) {
      case 'shield':
        visualizer.triggerShieldSuccess();
        break;
      case 'banhammer':
        visualizer.triggerBanhammer();
        break;
      case 'badge':
        visualizer.triggerBadgeSparkle();
        break;
      case 'breach':
        visualizer.triggerBreach();
        break;
    }
  });

  // Load persisted high score & badges
  await engine.initPersistence();

  // Resize handler
  const onResize = () => visualizer.resize();
  window.addEventListener('resize', onResize);

  // Expose deterministic window.game debug/playtest handle
  window.game = {
    get state() {
      return engine.getSnapshot();
    },
    sim(seconds: number) {
      engine.sim(seconds);
      visualizer.update(Math.min(0.1, seconds));
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    startNewGame(skipTutorial = false) {
      engine.startNewGame(skipTutorial);
    },
    selectPacket(id: string) {
      engine.selectPacket(id);
    },
    applyTool(action: DefenseAction) {
      engine.applyTool(action);
    },
    confirmTlsBlock() {
      engine.confirmTlsBlock();
    },
    dismissWizard() {
      engine.dismissWizard();
    },
  };

  // Main 60fps loop
  let lastTime = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    engine.step(dt);
    visualizer.update(dt);
    const snap = engine.getSnapshot();
    visualizer.render(snap.screen, engine.getPackets(), snap.integrity, snap.activePacketId);

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

void bootstrap();
