import { LevelDef, SimEvent, SimPlan, Widget } from './types';

function centerOf(w: Widget): { x: number; y: number } {
  return {
    x: w.col + w.colSpan * 0.5,
    y: w.row + w.rowSpan * 0.5,
  };
}

export function evaluateAndPlanSimulation(level: LevelDef, widgets: Widget[]): SimPlan {
  const active = widgets.filter((w) => !w.removed);
  const clutter = active.filter((w) => w.role === 'distraction');
  const primary = active.find((w) => w.role === 'primary');
  const secondary = active.find((w) => w.role === 'secondary');
  const fields = active.filter((w) => w.role === 'field').sort((a, b) => a.row - b.row);
  const door = active.find((w) => w.role === 'door');

  const events: SimEvent[] = [];
  const diagnostics: string[] = [];

  let t = 0.0;
  let baseEffort = level.id === 1 ? 3.8 : level.id === 2 ? 3.6 : 4.0;
  let penalty = 0;

  let clutterPenalty = 0;
  let fittsPenalty = 0;
  let contrastPenalty = 0;
  let hierarchyPenalty = 0;
  let feedbackPenalty = 0;
  let affordancePenalty = 0;
  let tabPenalty = 0;

  // Start cursor near top-center header
  events.push({
    time: t,
    x: level.gridCols * 0.5,
    y: 2.0,
    action: 'move',
    thought: 'Let\'s get this done...',
    heatIntensity: 0.25,
  });

  // 1. Cognitive Load / Clutter distractions
  const clutterPerItem = level.id === 1 ? 2.2 : level.id === 2 ? 1.4 : 2.0;
  for (const ad of clutter) {
    const c = centerOf(ad);
    t += 0.65;
    events.push({
      time: t,
      x: c.x,
      y: c.y,
      action: 'distract',
      widgetId: ad.id,
      thought: 'Whoa, what is this banner?!',
      heatIntensity: 0.85,
    });
    t += clutterPerItem - 0.65;
    clutterPenalty += clutterPerItem;
  }
  if (clutter.length > 0) {
    diagnostics.push(`Remove ${clutter.length} distracting banner${clutter.length > 1 ? 's' : ''} (Cognitive Load).`);
  }

  // 2. Norman Door Affordance (Level 2)
  if (door) {
    const dc = centerOf(door);
    t += 0.6;
    if (!door.affordanceFixed) {
      events.push({
        time: t,
        x: dc.x + 2.5,
        y: dc.y,
        action: 'hesitate',
        widgetId: door.id,
        thought: 'Why won\'t this pull handle open?!',
        heatIntensity: 1.0,
      });
      t += 1.4;
      events.push({
        time: t,
        x: dc.x + 2.3,
        y: dc.y + 0.3,
        action: 'misclick',
        widgetId: door.id,
        thought: 'Oh... it says PUSH!',
        heatIntensity: 0.95,
      });
      t += 1.2;
      affordancePenalty += 3.2;
      diagnostics.push('Fix the misleading pull-handle on the PUSH door (Norman Door Affordance).');
    } else {
      events.push({
        time: t,
        x: dc.x,
        y: dc.y,
        action: 'move',
        widgetId: door.id,
        thought: 'Clear PUSH plate — got it!',
        heatIntensity: 0.25,
      });
    }
  }

  // 3. Check Keyboard Tab Flow (Level 3)
  let tabClean = true;
  if (level.tools.includes('tab')) {
    const tabTargets = active.filter((w) => w.expectedTabOrder !== undefined);
    const matched = tabTargets.filter((w) => w.tabOrder === w.expectedTabOrder).length;
    if (matched < tabTargets.length) {
      tabClean = false;
      tabPenalty = matched === 0 ? 2.2 : 1.1;
      diagnostics.push('Wire Keyboard Tab order (1 → 2 → 3) using the Tab Flow tool.');
    }
  }

  // 4. Interact with form fields
  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const fc = centerOf(f);

    if (level.tools.includes('tab') && tabClean && f.tabOrder !== null) {
      t += 0.45;
      events.push({
        time: t,
        x: fc.x,
        y: fc.y,
        action: 'tab_jump',
        widgetId: f.id,
        thought: `Tab ${f.tabOrder} — fast!`,
        heatIntensity: 0.2,
      });
    } else {
      t += 0.7;
      events.push({
        time: t,
        x: fc.x,
        y: fc.y,
        action: 'move',
        widgetId: f.id,
        thought: i === 0 ? 'Filling this out...' : 'Next field...',
        heatIntensity: 0.3,
      });
    }

    if (f.contrastMode !== 'high') {
      t += 1.2;
      contrastPenalty += 1.2;
      events.push({
        time: t,
        x: fc.x - 1.2,
        y: fc.y,
        action: 'hesitate',
        widgetId: f.id,
        thought: 'Squinting... text is too faint!',
        heatIntensity: 0.75,
      });
      diagnostics.push(`Boost contrast on "${f.label}".`);
    }
  }

  // If Tab Flow wasn't wired on Level 3, add cursor hunting time
  if (tabPenalty > 0) {
    t += tabPenalty;
    events.push({
      time: t,
      x: level.gridCols * 0.5,
      y: 7.5,
      action: 'hesitate',
      thought: 'Tab key is stuck — switching to mouse...',
      heatIntensity: 0.7,
    });
  }

  // 5. Primary Action Button evaluation
  const lastField = fields[fields.length - 1];
  const errorField = fields.find((f) => Boolean(f.errorText));

  if (primary) {
    const pc = centerOf(primary);
    const area = primary.colSpan * primary.rowSpan;

    // Hierarchy check: primary should sit below the last form field
    const belowFields = lastField ? primary.row >= lastField.row + lastField.rowSpan : primary.row >= level.idealPrimaryMinRow;
    if (!belowFields) {
      const hp = level.id === 1 ? 2.4 : level.id === 2 ? 1.6 : 1.8;
      hierarchyPenalty += hp;
      t += hp * 0.5;
      events.push({
        time: t,
        x: level.gridCols * 0.5,
        y: (lastField ? lastField.row + lastField.rowSpan + 1 : 12),
        action: 'hesitate',
        thought: `Where is "${primary.label}"? Looking at the bottom...`,
        heatIntensity: 0.9,
      });
      t += hp * 0.5;
      diagnostics.push(`Move "${primary.label}" below the form fields (Visual Hierarchy).`);
    }

    // Primary button affordance (Level 2 cryptic icon)
    if (!primary.affordanceFixed) {
      affordancePenalty += 1.6;
      t += 1.6;
      events.push({
        time: t,
        x: pc.x,
        y: pc.y,
        action: 'hesitate',
        widgetId: primary.id,
        thought: 'Wait, what does "?" mean?',
        heatIntensity: 0.85,
      });
      diagnostics.push(`Use Affordance tool on "${primary.label}" to make its action obvious.`);
    }

    // Colorblind / Contrast confusion on Primary & Secondary
    if (primary.contrastMode !== 'high') {
      const cp = level.id === 1 ? 2.2 : level.id === 2 ? 1.2 : 3.4;
      contrastPenalty += cp;
      if (secondary && secondary.contrastMode === 'confusing_rg') {
        const sc = centerOf(secondary);
        t += cp * 0.55;
        events.push({
          time: t,
          x: sc.x,
          y: sc.y,
          action: 'misclick',
          widgetId: secondary.id,
          thought: 'Wait—which pill is Buy vs Cancel?!',
          heatIntensity: 0.95,
        });
        t += cp * 0.45;
      } else {
        t += cp;
        events.push({
          time: t,
          x: pc.x - 0.8,
          y: pc.y,
          action: 'hesitate',
          widgetId: primary.id,
          thought: 'This button blends into the page!',
          heatIntensity: 0.85,
        });
      }
      diagnostics.push(`Boost contrast on "${primary.label}" so it stands out clearly.`);
    }

    if (secondary && secondary.contrastMode !== 'high') {
      const sp = 2.2;
      contrastPenalty += sp;
      const sc = centerOf(secondary);
      t += sp;
      events.push({
        time: t,
        x: sc.x,
        y: sc.y,
        action: 'hesitate',
        widgetId: secondary.id,
        thought: 'Cancel looks just like the Buy button!',
        heatIntensity: 0.85,
      });
      diagnostics.push('Use Contrast tool on "Cancel" so it is visually distinct from the primary button.');
    }

    // Fitts's Law target size check
    const minArea = level.idealPrimaryMinArea;
    if (area < minArea) {
      const fullPenalty = level.id === 1 ? 2.6 : 1.6;
      const fp = area < minArea * 0.55 ? fullPenalty : fullPenalty * 0.5;
      fittsPenalty += fp;
      t += fp * 0.5;
      events.push({
        time: t,
        x: pc.x + primary.colSpan * 0.55 + 0.4,
        y: pc.y + 0.35,
        action: 'misclick',
        widgetId: primary.id,
        thought: 'Oops! Missed—button is way too small!',
        heatIntensity: 0.95,
      });
      t += fp * 0.5;
      diagnostics.push(`Enlarge "${primary.label}" with Size + (Fitts's Law).`);
    }

    // Feedback Loop: incomplete field test
    if (errorField) {
      const efc = centerOf(errorField);
      if (!errorField.feedbackEnabled) {
        const fp = level.id === 1 ? 2.0 : level.id === 2 ? 0.6 : 0.7;
        feedbackPenalty += fp;
        t += fp * 0.5;
        events.push({
          time: t,
          x: pc.x,
          y: pc.y,
          action: 'error_stall',
          widgetId: primary.id,
          thought: 'Nothing happened?! Did it freeze?',
          heatIntensity: 1.0,
        });
        t += fp * 0.5;
        events.push({
          time: t,
          x: efc.x,
          y: efc.y,
          action: 'hesitate',
          widgetId: errorField.id,
          thought: 'Oh! I missed a required field!',
          heatIntensity: 0.75,
        });
        diagnostics.push(`Enable Feedback on "${errorField.label}" to show inline red error text.`);
      } else {
        // Inline error highlights instantly and user fixes in 0.4s!
        t += 0.35;
        events.push({
          time: t,
          x: efc.x,
          y: efc.y,
          action: 'inline_error',
          widgetId: errorField.id,
          thought: 'Instant red alert — fixed!',
          heatIntensity: 0.35,
        });
      }
    }

    // Final click on Primary button
    if (!primary.feedbackEnabled) {
      const bp = level.id === 1 ? 1.0 : level.id === 2 ? 0.6 : 0.7;
      feedbackPenalty += bp;
      t += bp;
      events.push({
        time: t,
        x: pc.x,
        y: pc.y,
        action: 'hesitate',
        widgetId: primary.id,
        thought: 'Wait... did my click register?',
        heatIntensity: 0.7,
      });
      diagnostics.push(`Enable Feedback on "${primary.label}" for a clear click ripple pulse.`);
    }

    // Final success click
    t += 0.55;
    events.push({
      time: t,
      x: pc.x,
      y: pc.y,
      action: 'click_success',
      widgetId: primary.id,
      thought: primary.feedbackEnabled ? 'Ripple confirmed! Effortless!' : 'Finally worked!',
      heatIntensity: 0.3,
    });
  }

  penalty =
    clutterPenalty +
    fittsPenalty +
    contrastPenalty +
    hierarchyPenalty +
    feedbackPenalty +
    affordancePenalty +
    tabPenalty;

  const totalTime = Math.round((baseEffort + penalty) * 10) / 10;

  // Normalize event timestamps smoothly to match totalTime
  const rawEnd = events.length > 0 ? events[events.length - 1].time : 1;
  const scale = rawEnd > 0 ? totalTime / rawEnd : 1;
  for (const ev of events) {
    ev.time = ev.time * scale;
  }

  const reductionPct = Math.max(
    0,
    Math.round(((level.baselineTime - totalTime) / level.baselineTime) * 100)
  );
  const passed = reductionPct >= level.targetReductionPct;

  return {
    totalTime,
    reductionPct,
    passed,
    events,
    diagnostics,
    scoreBreakdown: {
      clutter: clutterPenalty === 0 ? 100 : 0,
      fitts: fittsPenalty === 0 ? 100 : 40,
      contrast: contrastPenalty === 0 ? 100 : 0,
      hierarchy: hierarchyPenalty === 0 ? 100 : 0,
      feedback: feedbackPenalty === 0 ? 100 : 0,
      affordance: affordancePenalty === 0 ? 100 : 0,
      tabNav: tabPenalty === 0 ? 100 : 0,
    },
  };
}
