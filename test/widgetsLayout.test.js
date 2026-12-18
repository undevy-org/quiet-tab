import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { placeTooltip, tooltipCoversTile, tooltipOverlapsTrigger, tooltipPassesThrough } from "../src/widgetsLayout.js";

describe("placeTooltip", () => {
  const vp = { width: 1280, height: 800 };
  const tip = { width: 200, height: 60 };
  const trig = (left, top, width = 52, height = 52) => ({ left, top, width, bottom: top + height });

  it("goes above the trigger when there is room and centers on it", () => {
    const p = placeTooltip({ trigger: trig(600, 300), tooltip: tip, viewport: vp });
    assert.deepEqual(p, { left: 600 + 26 - 100, top: 300 - 8 - 60, side: "top" });
  });
  it("goes below when the room above is smaller than tooltip + gap + margin", () => {
    const p = placeTooltip({ trigger: trig(600, 27), tooltip: tip, viewport: vp });
    assert.equal(p.side, "bottom");
    assert.equal(p.top, 27 + 52 + 8);
  });
  it("clamps horizontally to the margin at both edges", () => {
    assert.equal(placeTooltip({ trigger: trig(0, 300), tooltip: tip, viewport: vp }).left, 8);
    assert.equal(placeTooltip({ trigger: trig(1250, 300, 30), tooltip: tip, viewport: vp }).left, 1280 - 8 - 200);
  });
  it("never leaves the viewport when the tooltip is wider than the room", () => {
    const p = placeTooltip({ trigger: trig(100, 300), tooltip: { width: 400, height: 60 }, viewport: { width: 320, height: 600 } });
    assert.equal(p.left, 8);
  });
  it("keeps the tooltip inside the viewport vertically when neither side fits well", () => {
    const p = placeTooltip({ trigger: trig(100, 5, 52, 590), tooltip: { width: 100, height: 80 }, viewport: { width: 320, height: 600 } });
    assert.ok(p.top >= 8 && p.top + 80 <= 600 - 8);
    assert.deepEqual(p, { left: 76, top: 512, side: "bottom" });
  });
  it("switches side exactly at tooltip + gap + margin of room above", () => {
    const at = placeTooltip({ trigger: trig(600, 76), tooltip: tip, viewport: vp });
    assert.deepEqual([at.side, at.top], ["top", 8]);
    assert.equal(placeTooltip({ trigger: trig(600, 75), tooltip: tip, viewport: vp }).side, "bottom");
  });
  it("stays on top near the viewport bottom when there is no room below", () => {
    const p = placeTooltip({ trigger: trig(600, 740), tooltip: tip, viewport: vp });
    assert.equal(p.side, "top");
  });
  it("goes below (and is clamped) when above does not fit, even if below fits worse", () => {
    const p = placeTooltip({
      trigger: { left: 100, top: 40, width: 52, bottom: 92 },
      tooltip: { width: 100, height: 80 },
      viewport: { width: 320, height: 100 }
    });
    assert.equal(p.side, "bottom");
    assert.equal(p.top, 12);
  });
});

describe("widgetsLayout exports", () => {
  it("exports only what is still imported: placeTooltip, tooltipCoversTile, tooltipOverlapsTrigger and tooltipPassesThrough", async () => {
    const mod = await import("../src/widgetsLayout.js");
    assert.deepEqual(Object.keys(mod).sort(), ["placeTooltip", "tooltipCoversTile", "tooltipOverlapsTrigger", "tooltipPassesThrough"]);
  });
});

describe("tooltipOverlapsTrigger (the hoverable tooltip is pass-through where it would cover its trigger, Ruling 8)", () => {
  const vp = { width: 1280, height: 800 };
  const box = (left, top, width, height) => ({ left, top, width, bottom: top + height });
  const placed = (trigger, tooltip, viewport) => {
    const p = placeTooltip({ trigger, tooltip, viewport });
    return { p, overlaps: tooltipOverlapsTrigger({ trigger, tooltip: { left: p.left, top: p.top, width: tooltip.width, height: tooltip.height } }) };
  };

  it("a tooltip above its trigger, 8px away, does not overlap it", () => {
    const { p, overlaps } = placed(box(600, 300, 72, 72), { width: 200, height: 53 }, vp);
    assert.equal(p.side, "top");
    assert.equal(overlaps, false);
  });
  it("a tooltip below its trigger (a tile in the first row), 8px away, does not overlap it", () => {
    const { p, overlaps } = placed(box(84, 16, 72, 72), { width: 260, height: 53 }, vp);
    assert.equal(p.side, "bottom");
    assert.equal(overlaps, false);
  });
  it("a tall tile in a window 200px high is covered by the clamped tooltip: the case of the exception", () => {
    const trigger = box(84, 16, 152, 152);
    const { overlaps } = placed(trigger, { width: 260, height: 53 }, { width: 1280, height: 200 });
    assert.equal(overlaps, true);
  });
  it("the same tile in a window 800px high is not covered", () => {
    assert.equal(placed(box(84, 16, 152, 152), { width: 260, height: 53 }, vp).overlaps, false);
  });
  it("a window too low for either side: the clamp puts the tooltip over a small tile, and the test says so", () => {
    const { overlaps } = placed(box(100, 5, 52, 590), { width: 100, height: 80 }, { width: 320, height: 600 });
    assert.equal(overlaps, true);
  });
  it("touching edges share no area, a box that is inside the trigger does", () => {
    const trigger = box(100, 100, 50, 50);
    assert.equal(tooltipOverlapsTrigger({ trigger, tooltip: { left: 100, top: 150, width: 50, height: 20 } }), false, "the tooltip starts where the trigger ends");
    assert.equal(tooltipOverlapsTrigger({ trigger, tooltip: { left: 150, top: 100, width: 20, height: 50 } }), false, "the tooltip starts where the trigger ends on the right");
    assert.equal(tooltipOverlapsTrigger({ trigger, tooltip: { left: 110, top: 110, width: 10, height: 10 } }), true);
    assert.equal(tooltipOverlapsTrigger({ trigger, tooltip: { left: 120, top: 149, width: 10, height: 10 } }), true, "one pixel row of overlap");
  });
});

describe("tooltipPassesThrough (a tooltip whose strip would reach onto its trigger is pass-through, Ruling 8 as extended in round 1)", () => {
  // trigger: left 100, top 300, 72 wide, 72 high (bottom 372). A tooltip 200 wide, 53 high, centred over it.
  const trigger = { left: 100, top: 300, bottom: 372, width: 72 };
  const tip = (top) => ({ left: 36, top, width: 200, height: 53 });
  it("a gap of 8 above the trigger is hoverable (the strip ends on the tile's edge)", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(300 - 8 - 53) }), false);
  });
  it("a gap of 7.5 above the trigger is pass-through", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(300 - 7.5 - 53) }), true);
  });
  it("a gap of 0 above the trigger (touching) is pass-through", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(300 - 53) }), true);
  });
  it("a gap of 8 below the trigger is hoverable", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(372 + 8) }), false);
  });
  it("a gap of 7.5 below the trigger is pass-through", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(372 + 7.5) }), true);
  });
  it("a gap of 0 below the trigger (touching) is pass-through", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(372) }), true);
  });
  it("an overlap with the trigger is pass-through, on either side", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(300 - 20) }), true, "over the top edge");
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(372 - 20) }), true, "over the bottom edge");
    assert.equal(tooltipPassesThrough({ trigger, tooltip: tip(320) }), true, "inside it");
  });
  it("a tooltip that shares no width with the trigger cannot cover its edge: it is not made pass-through by a short gap", () => {
    assert.equal(tooltipPassesThrough({ trigger, tooltip: { left: 400, top: 300 - 3 - 53, width: 100, height: 53 } }), false);
  });
  it("the gap is the one placeTooltip leaves: its normal placements are hoverable, the clamped ones are not", () => {
    const place = (tr, tt, viewport) => {
      const p = placeTooltip({ trigger: tr, tooltip: tt, viewport });
      return tooltipPassesThrough({ trigger: tr, tooltip: { left: p.left, top: p.top, width: tt.width, height: tt.height } });
    };
    assert.equal(place({ left: 600, top: 300, bottom: 372, width: 72 }, { width: 200, height: 53 }, { width: 1280, height: 800 }), false, "above, 8px");
    assert.equal(place({ left: 84, top: 16, bottom: 88, width: 72 }, { width: 260, height: 53 }, { width: 1280, height: 800 }), false, "below, 8px");
    // a window too low for either side: the bottom side is clamped up to the viewport and leaves less than the gap
    assert.equal(place({ left: 100, top: 20, bottom: 92, width: 72 }, { width: 200, height: 53 }, { width: 1280, height: 150 }), true);
  });
});

describe("tooltipCoversTile and tooltipPassesThrough over the other tiles (stage 5, decision 6, Ruling 8: a pointer tooltip that covers another tile is pass-through)", () => {
  const tooltip = { left: 100, top: 100, width: 200, height: 50 };
  const box = (left, top, width = 72, height = 72) => ({ left, top, width, height });
  it("a tile that intersects the tooltip is covered", () => {
    assert.equal(tooltipCoversTile({ tooltip, others: [box(250, 120)] }), true);
    assert.equal(tooltipCoversTile({ tooltip, others: [box(0, 0), box(150, 140)] }), true, "any of the tiles");
  });
  it("a tile that only touches an edge is not covered, on all four sides", () => {
    assert.equal(tooltipCoversTile({ tooltip, others: [box(300, 100)] }), false, "right");
    assert.equal(tooltipCoversTile({ tooltip, others: [box(100 - 72, 100)] }), false, "left");
    assert.equal(tooltipCoversTile({ tooltip, others: [box(100, 150)] }), false, "below");
    assert.equal(tooltipCoversTile({ tooltip, others: [box(100, 100 - 72)] }), false, "above");
  });
  it("an empty list, or none given, covers nothing", () => {
    assert.equal(tooltipCoversTile({ tooltip, others: [] }), false);
    assert.equal(tooltipCoversTile({ tooltip }), false);
  });
  it("tooltipPassesThrough is true over another tile and false where nothing is covered; the trigger itself is not in the list", () => {
    const trigger = { left: 100, top: 300, bottom: 372, width: 72 };
    const above = { left: 36, top: 300 - 8 - 53, width: 200, height: 53 };
    assert.equal(tooltipPassesThrough({ trigger, tooltip: above, others: [] }), false);
    assert.equal(tooltipPassesThrough({ trigger, tooltip: above, others: [box(40, 250 - 20)] }), true);
    assert.equal(tooltipPassesThrough({ trigger, tooltip: above, others: [box(40, 300 - 8 - 53 - 72)] }), false, "touching only");
    assert.equal(tooltipPassesThrough({ trigger, tooltip: above }), false, "no list given");
  });
});

describe("data-side is the side the tooltip really stands on whenever the tooltip is hoverable (round 2: the clamp never moves it to the other side of its trigger)", () => {
  it("over a sweep of triggers, tooltips and window heights, a tooltip that is not pass-through and shares the trigger's width stands on `side` with at least the gap", () => {
    let hoverableTop = 0;
    let hoverableBottom = 0;
    let passThrough = 0;
    for (const vh of [120, 150, 200, 320, 600, 800]) {
      for (const th of [20, 53, 80, 140]) {
        for (const triggerHeight of [52, 104, 300]) {
          for (let top = -400; top <= vh + 400; top += 5) {
            const trigger = { top, bottom: top + triggerHeight, left: 100, width: 72 };
            const tooltip = { width: 200, height: th };
            const p = placeTooltip({ trigger, tooltip, viewport: { width: 1280, height: vh } });
            const placed = { left: p.left, top: p.top, width: tooltip.width, height: th };
            if (tooltipPassesThrough({ trigger, tooltip: placed })) { passThrough += 1; continue; }
            const sharesWidth = placed.left < trigger.left + trigger.width && trigger.left < placed.left + placed.width;
            if (!sharesWidth) continue;
            if (p.side === "top") {
              hoverableTop += 1;
              assert.ok(placed.top + th <= trigger.top - 8 + 0.01, `side top, vh ${vh}, tooltip ${th}, trigger ${top}+${triggerHeight}: the tooltip is not above the trigger by the gap`);
            } else {
              hoverableBottom += 1;
              assert.ok(placed.top >= trigger.bottom + 8 - 0.01, `side bottom, vh ${vh}, tooltip ${th}, trigger ${top}+${triggerHeight}: the tooltip is not below the trigger by the gap`);
            }
          }
        }
      }
    }
    assert.ok(hoverableTop > 100 && hoverableBottom > 100 && passThrough > 100, `the sweep reaches all three outcomes: ${hoverableTop} top, ${hoverableBottom} bottom, ${passThrough} pass-through`);
  });
});
