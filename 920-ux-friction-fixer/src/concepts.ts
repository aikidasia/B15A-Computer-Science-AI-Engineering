import { ConceptDef } from './types';

export const CONCEPTS: Record<string, ConceptDef> = {
  visual_hierarchy: {
    id: 'visual_hierarchy',
    title: 'Visual Hierarchy',
    tagline: 'Guide the eye from first step to last step.',
    plainDefinition:
      'Visual hierarchy means arranging things on a screen in a clear order of importance. Our eyes naturally read from top to bottom, so the main action button belongs right below the form fields—not hidden in a corner!',
    realWorldExample:
      'Like a well-written recipe: ingredients come first, steps come next, and "Serve!" is at the bottom.',
    studioTip:
      'Use the Move tool to drag buttons into a natural top-to-bottom flow.'
  },
  fitts_law: {
    id: 'fitts_law',
    title: "Fitts's Law",
    tagline: 'Bigger and closer buttons are much faster to click!',
    plainDefinition:
      "Fitts's Law is a famous rule in human-computer interaction: the smaller or farther away a button is, the longer it takes to aim and click it—and the more likely you are to miss!",
    realWorldExample:
      'That is why car brake pedals are huge and right next to your foot, while the hazard-light button is smaller and out of the way.',
    studioTip:
      'Use the Size + tool to enlarge the main action button so thumbs and cursors hit it effortlessly.'
  },
  feedback_loop: {
    id: 'feedback_loop',
    title: 'Feedback Loops',
    tagline: 'Always tell the user what just happened—or what to fix.',
    plainDefinition:
      'A feedback loop is the screen answering back right away. A subtle ripple pulse confirms a button press worked, and a glowing red border with plain error text tells you immediately if a box was left blank.',
    realWorldExample:
      'An elevator button lights up when you press it so you know it heard you—you do not have to keep mashing it!',
    studioTip:
      'Use the Feedback tool on form fields and primary buttons to add inline error highlights and click ripples.'
  },
  affordance: {
    id: 'affordance',
    title: 'Affordances & "Norman Doors"',
    tagline: 'An object’s shape should show you how to use it without a manual.',
    plainDefinition:
      'An affordance is a visual clue that shows what an object can do. A "Norman Door" (named after UX pioneer Don Norman) has a pull-handle on a PUSH-only door, tricking everyone who walks up to it!',
    realWorldExample:
      'A flat metal plate signals "PUSH", while a grab handle signals "PULL". Good buttons look pressable and clearly state what they do.',
    studioTip:
      'Use the Affordance tool to replace misleading handles or cryptic icons with clear push-plates and labels.'
  },
  cognitive_load: {
    id: 'cognitive_load',
    title: 'Cognitive Load',
    tagline: 'Too much clutter slows down the human brain.',
    plainDefinition:
      'Cognitive load is the mental effort needed to figure out a screen. Flashing ads, duplicate banners, and crowded pop-ups compete for attention and make simple tasks feel exhausting.',
    realWorldExample:
      'Trying to find your keys on a clean desk takes 1 second; finding them on a messy pile of papers takes 20 seconds.',
    studioTip:
      'Use the Declutter tool to sweep away distracting banners and pop-ups.'
  },
  colorblind_contrast: {
    id: 'colorblind_contrast',
    title: 'Colorblind-Safe Contrast',
    tagline: 'Never rely on red vs. green alone—use strong contrast and clear labels.',
    plainDefinition:
      'About 1 in 12 boys and 1 in 200 girls have red-green color vision deficiency. Pale gray text or matching red/green buttons can become unreadable or look identical! High contrast + distinct shapes/icons help everyone.',
    realWorldExample:
      'Traffic lights always put Red at the top and Green at the bottom so drivers do not have to rely on color alone.',
    studioTip:
      'Toggle "Colorblind View" in the top bar to see the problem, then use the Contrast tool to apply a WCAG-safe palette!'
  },
  keyboard_nav: {
    id: 'keyboard_nav',
    title: 'Keyboard Navigation (Tab Flow)',
    tagline: 'Great interfaces work smoothly without even touching a mouse.',
    plainDefinition:
      'Many people—including power users, screen-reader users, and people with motor disabilities—navigate apps by pressing the Tab key. Setting a logical 1 → 2 → 3 Tab order lets users zip through a form cleanly.',
    realWorldExample:
      'Pressing Tab to jump straight from Username to Password to Sign In without lifting your hands off the keyboard.',
    studioTip:
      'Use the Tab Flow tool to tap interactive fields and buttons in top-to-bottom order (1 → 2 → 3).'
  }
};
