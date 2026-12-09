import type { ConvertibleSlide } from "./checklistSlides";

// Keep legacy publishing statuses without retaining the removed editor.
export function visibleToStudent(slide: ConvertibleSlide) {
  return !slide.status || slide.status === "postado";
}