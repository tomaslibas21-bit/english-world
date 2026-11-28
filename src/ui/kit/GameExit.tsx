import type { ButtonHTMLAttributes, Ref } from "react";
import { HL } from "../i18n";
import { Icon } from "../icons";
import "./gameExit.css";

export const activityExitLabel = HL === "es" ? "Salir" : HL === "en" ? "Exit" : "Baigti";

type GameExitProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "type"> & {
  label: string;
  iconOnly?: boolean;
  showEscape?: boolean;
  /** For games without a header row. In headers, the button takes its own space. */
  corner?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

export function GameExit({ label, iconOnly, showEscape, corner, className, ...button }: GameExitProps) {
  return <button type="button" data-pad-back aria-label={label} title={label} {...button}
    className={["game-exit", iconOnly && "game-exit-icon", corner && "game-exit-corner", className].filter(Boolean).join(" ")}>
    <Icon name="close" size={18} />
    {!iconOnly && <span>{label}</span>}
    {showEscape && <kbd aria-hidden="true">Esc</kbd>}
  </button>;
}
