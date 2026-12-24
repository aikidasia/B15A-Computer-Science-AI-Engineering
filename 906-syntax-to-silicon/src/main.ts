import { SyntaxToSiliconGame } from './game';

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }

  const canvas = document.getElementById('circuit-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #circuit-canvas element');
  }

  const game = new SyntaxToSiliconGame(canvas);
  await game.boot();
}

bootstrap().catch((err) => {
  console.error('Failed to boot Syntax to Silicon:', err);
});
