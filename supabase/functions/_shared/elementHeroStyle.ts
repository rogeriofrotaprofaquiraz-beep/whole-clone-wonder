/** Visual direction observed in the supplied Elemental Heroes reference. */
export function elementHeroStyle(element: {
  symbol: string;
  name: string;
  heroName?: string | null;
  description?: string | null;
}): string {
  return [
    `ELEMENTAL HERO ART DIRECTION: cinematic photorealistic full-body superhero personifying ${element.name}, chemical symbol "${element.symbol}"${element.heroName ? `, known as ${element.heroName}` : ""}.`,
    "Premium movie-quality character: detailed layered metallic armor, sculpted chest and shoulder plates, articulated gauntlets and boots, realistic skin and physically believable material reflections. Flowing cape unless the user's appearance explicitly excludes it.",
    `CHEMICAL IDENTITY: make costume materials, palette, environment and visible powers specific to ${element.name}, not interchangeable generic superheroes. Carbon can evoke graphite and diamond facets; iron can evoke forged metal and magnetic fragments; gases can evoke translucent luminous vapor. These are visual metaphors, not claims about the element's natural color.`,
    `CHEST EMBLEM: the exact case-sensitive chemical symbol "${element.symbol}" appears once, large and luminous at the center of the chest, integrated into the armor. No other lettering in the artwork.`,
    "COMPOSITION: one centered hero, complete head, hands, cape and boots visible with breathing room around the silhouette. Heroic upright or subtly levitating stance, restrained low-angle camera. Do not crop the feet.",
    "ENVIRONMENT: an immersive cinematic setting connected to the element, luminous atmospheric energy, restrained sparks or floating mineral fragments, dramatic backlight and balanced frontal fill that keeps the face and armor clearly visible. Not a generic bright laboratory unless the user explicitly selects a laboratory.",
    "Preserve all explicitly selected gender, skin tone, hair, build, outfit, accessories and scene; this art direction changes rendering quality, not the person's chosen identity. No cartoon, anime, flat drawing, trading-card frame, corner badges, caption band, watermarks or interface.",
    element.description ? `ELEMENT HERO CONTEXT: ${element.description}` : "",
  ].filter(Boolean).join("\n");
}