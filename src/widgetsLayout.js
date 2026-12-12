// Where the shared tooltip goes: above the trigger if it fits, else below; centered on the
// trigger and clamped so it never leaves the viewport. Pure so it is testable without a DOM.
export function placeTooltip({ trigger, tooltip, viewport, gap = 8, margin = 8 }) {
  const spaceAbove = trigger.top - gap - margin;
  const side = spaceAbove >= tooltip.height ? "top" : "bottom";
  const rawTop = side === "top" ? trigger.top - gap - tooltip.height : trigger.bottom + gap;
  const top = Math.min(Math.max(rawTop, margin), Math.max(margin, viewport.height - margin - tooltip.height));
  const centered = trigger.left + trigger.width / 2 - tooltip.width / 2;
  const maxLeft = Math.max(margin, viewport.width - margin - tooltip.width);
  return { left: Math.min(Math.max(centered, margin), maxLeft), top, side };
}

// Does the placed tooltip cover its own trigger? That happens where the clamp has no room on either side (a window too low, or a tall tile in a low
// window). A hoverable tooltip there would hide the tile it explains, so newtab.js leaves it pass-through (docs/visual-language-controls.md Ruling 8).
// `trigger` is the shape placeTooltip takes ({ top, bottom, left, width }), `tooltip` the placed box ({ left, top, width, height }); touching edges do not overlap.
export function tooltipOverlapsTrigger({ trigger, tooltip }) {
  return (
    tooltip.left < trigger.left + trigger.width &&
    trigger.left < tooltip.left + tooltip.width &&
    tooltip.top < trigger.bottom &&
    trigger.top < tooltip.top + tooltip.height
  );
}

// Must the tooltip be pass-through? Yes where it overlaps its trigger, and where the clamp left less than `gap` between them over the trigger's width: the
// tooltip's strip (as high as the gap) would then reach onto the tile's edge and take its presses (Ruling 8). A gap of exactly `gap` is hoverable.
export function tooltipPassesThrough({ trigger, tooltip, gap = 8 }) {
  if (tooltipOverlapsTrigger({ trigger, tooltip })) return true;
  const sharesWidth = tooltip.left < trigger.left + trigger.width && trigger.left < tooltip.left + tooltip.width;
  const apart = tooltip.top >= trigger.bottom ? tooltip.top - trigger.bottom : trigger.top - (tooltip.top + tooltip.height);
  return sharesWidth && apart < gap - 0.01;
}
