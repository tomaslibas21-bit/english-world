import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";
import { L } from "./i18n";

/** Keep a visible scroll affordance above fixed scene controls until the last line is reached. */
export function ScrollCue({ children, className }: { children: ReactNode; className: string }) {
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wrapper = frame.current;
    const content = wrapper?.querySelector<HTMLElement>("[data-scroll-content]");
    if (!wrapper || !content) return;
    const update = () => wrapper.toggleAttribute("data-more-below",
      content.scrollHeight > content.clientHeight + content.scrollTop + 2);
    const observer = new ResizeObserver(update);
    observer.observe(content);
    for (const child of content.children) observer.observe(child);
    content.addEventListener("scroll", update, { passive: true });
    update();
    return () => { observer.disconnect(); content.removeEventListener("scroll", update); };
  }, [children]);
  return <div ref={frame} className={`scroll-cue ${className}`}>
    {children}
    <button type="button" className="scroll-cue-button" aria-label={L("Rodyti visą tekstą ↓")} onClick={() => {
      const content = frame.current?.querySelector<HTMLElement>("[data-scroll-content]");
      content?.scrollBy({ top: content.clientHeight * .75, behavior: "smooth" });
    }}><Icon name="chevronDown" size={20} /></button>
  </div>;
}
