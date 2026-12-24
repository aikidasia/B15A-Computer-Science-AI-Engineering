import type { ConceptCard, ConceptId } from './types';

export const CONCEPTS: Record<ConceptId, ConceptCard> = {
  huffman: {
    id: 'huffman',
    badge: 'LOSSLESS TEXT • ZIP',
    title: 'Huffman Binary Trees',
    subtitle: 'Give common letters short bit codes, and rare letters longer ones.',
    summary:
      'Normally every letter uses the same number of 0s and 1s (bits). A Huffman tree packs text tighter by combining the two least-common letters first, building a binary tree where frequent letters sit near the top with tiny codes like "0" or "10".',
    realWorld:
      'Real-world tools like ZIP files, PDFs, and web pages use Huffman coding to shrink text without losing a single character!',
    vocab: [
      { term: 'Bit', meaning: 'A single binary switch: either 0 or 1.' },
      { term: 'Lossless', meaning: 'Shrinking a file so it unpacks back 100% identical.' },
      { term: 'Frequency', meaning: 'How often a letter appears in the file.' },
    ],
    ctaLabel: 'Start Building Tree',
  },
  scramble: {
    id: 'scramble',
    badge: 'SYSTEM ALERT • BUFFER',
    title: 'Panic Scramble & Corrupted Blocks',
    subtitle: 'Unassigned letters pile up fast when a live data stream is incoming!',
    summary:
      'When new files stream into a server, unassigned letters queue up in the memory buffer. Merge the two smallest frequency nodes quickly to clear corrupted blocks before the buffer hits 100% and triggers a system crash.',
    realWorld:
      'Real network routers and file packers must compress incoming data faster than it arrives, or packets drop and corrupt the transfer.',
    vocab: [
      { term: 'Buffer', meaning: 'Temporary waiting space for incoming data.' },
      { term: 'Corrupted Block', meaning: 'Unpacked data that got jumbled before encoding.' },
    ],
    ctaLabel: 'Got It — Pack Fast!',
  },
  rle: {
    id: 'rle',
    badge: 'LOSSLESS PIXELS • PNG',
    title: 'Run-Length Encoding (RLE)',
    subtitle: 'Group repeated colors into one compact (count × color) tag.',
    summary:
      'Flat blue skies and solid backgrounds repeat the exact same pixel color over and over. Instead of storing "BLUE, BLUE, BLUE, BLUE, BLUE, BLUE", Run-Length Encoding stores "6 × BLUE"—saving huge amounts of space with zero quality loss!',
    realWorld:
      'Simple icons, fax machines, BMP, and PNG image compression use run-length patterns to shrink flat color areas cleanly.',
    vocab: [
      { term: 'Run', meaning: 'A row of identical matching pixels sitting side by side.' },
      { term: 'Pixel', meaning: 'One tiny colored square in a digital picture.' },
    ],
    ctaLabel: 'Start Swiping Pixels',
  },
  jpeg: {
    id: 'jpeg',
    badge: 'LOSSY VISUAL • JPEG',
    title: 'Lossy Image Compression (JPEG)',
    subtitle: 'Trim tiny details human eyes barely notice to fit tight bandwidth.',
    summary:
      'Lossless compression can only shrink photos so far. JPEG splits pictures into 8×8 pixel blocks and gently smooths out tiny color differences. Push compression too far, though, and blocky artifacts appear!',
    realWorld:
      'Every smartphone photo and website image uses JPEG-style lossy compression so pictures load in a split second over Wi-Fi or cellular.',
    vocab: [
      { term: 'Lossy', meaning: 'Permanently removing tiny details to make a file much smaller.' },
      { term: 'Artifact', meaning: 'Visible blur or blocky squares caused by over-compressing.' },
      { term: 'Bandwidth', meaning: 'Maximum file size that can travel across a connection.' },
    ],
    ctaLabel: 'Dial JPEG Quality',
  },
  mp3: {
    id: 'mp3',
    badge: 'LOSSY AUDIO • MP3',
    title: 'Psychoacoustic Masking (MP3)',
    subtitle: 'Drop frequencies human ears cannot hear to shrink music files.',
    summary:
      'Human ears hear mid-range voices best, struggle with ultra-high pitches, and miss quiet sounds right next to loud beats (called masking). MP3 removes those hidden sounds to shrink audio by 80%+ while still sounding clear!',
    realWorld:
      'Music streaming apps, podcasts, and video calls rely on psychoacoustic models (MP3 / AAC) to stream crisp audio without huge downloads.',
    vocab: [
      { term: 'Psychoacoustics', meaning: 'The science of how human brains perceive sound.' },
      { term: 'Masking', meaning: 'When a loud sound hides a quieter sound nearby in pitch.' },
      { term: 'Bitrate (kbps)', meaning: 'How many thousands of bits describe each second of audio.' },
    ],
    ctaLabel: 'Open Audio Workbench',
  },
};
