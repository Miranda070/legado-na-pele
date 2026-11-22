import { WhatsAppIcon } from "./Icons.jsx";
import { waLink } from "../config.js";

export default function WhatsAppFloat() {
  return (
    <a
      className="wa-float"
      href={waLink(undefined, "Oi! Vim pelo site da Legado na Pele e queria tirar uma dúvida.")}
      target="_blank"
      rel="noreferrer"
      aria-label="Falar no WhatsApp"
    >
      <WhatsAppIcon width={28} height={28} />
    </a>
  );
}
