import type { GlossaryEntry } from '../types';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Life-Cycle Assessment (LCA)',
    category: 'Core Method',
    plainDefinition:
      'A full environmental report card that measures a product’s impact from raw materials all the way to disposal or recycling.',
    realWorldExample:
      'Engineers use LCA to compare whether a cotton tote, paper bag, or plastic bag creates less total pollution over its lifetime.',
  },
  {
    term: 'Embodied Carbon',
    category: 'Manufacturing',
    plainDefinition:
      'All the greenhouse gases (measured in CO₂e) emitted while extracting materials, making parts in factories, and shipping a product before you even use it.',
    realWorldExample:
      'A stainless steel bottle has high embodied carbon from smelting metal—switching the factory to solar power slashes that upfront carbon.',
  },
  {
    term: 'Break-Even Reuse Point',
    category: 'Use Phase',
    plainDefinition:
      'The exact number of times you must reuse a durable product so its footprint per use becomes smaller than a single-use disposable.',
    realWorldExample:
      'If a cotton tote takes 30× more carbon to make than a plastic bag, reusing it 31+ times makes the tote the greener choice!',
  },
  {
    term: 'Cradle-to-Grave vs. Cradle-to-Cradle',
    category: 'Circular Design',
    plainDefinition:
      'Cradle-to-Grave means "make, use, and throw away in a landfill." Cradle-to-Cradle designs products so old materials become nutrients or parts for brand-new products.',
    realWorldExample:
      'A modular steel bottle with replaceable seals and 100% recyclable metal keeps materials looping forever.',
  },
  {
    term: 'Water Footprint & Depletion',
    category: 'Extraction',
    plainDefinition:
      'The total fresh water used to grow crops, cool machinery, or process raw materials. Pulling water faster than nature refills it causes water depletion.',
    realWorldExample:
      'Virgin irrigated cotton is very thirsty; using recycled cotton and drip irrigation can save over 70% of that water.',
  },
  {
    term: 'Downcycling vs. Modular Recycling',
    category: 'End-of-Life',
    plainDefinition:
      'Downcycling turns waste into a lower-quality material that eventually becomes trash. Modular recycling cleanly separates parts to rebuild high-quality products.',
    realWorldExample:
      'Turning plastic bottles into one-way stuffing is downcycling; melting clean aluminum cans back into new cans is closed-loop recycling.',
  },
];
