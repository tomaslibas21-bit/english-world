/** Placement styles can flush a pending content/font layout. Use the resulting border box before paint. */
export function placeMeasuredBubble(
  element: Pick<HTMLElement, "getBoundingClientRect">,
  place: (size: Pick<DOMRect, "width" | "height">) => void,
) {
  const measured = element.getBoundingClientRect();
  place(measured);
  const final = element.getBoundingClientRect();
  if (final.width !== measured.width || final.height !== measured.height) place(final);
}
