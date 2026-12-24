import { bootKernelVisionLab } from './game';

async function main(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const canvas = document.getElementById('lab-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #lab-canvas element');
  }
  window.game = bootKernelVisionLab(canvas);
}

void main();
