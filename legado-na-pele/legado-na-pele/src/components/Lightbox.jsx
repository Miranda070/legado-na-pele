import { useEffect } from "react";
import { CloseIcon, ChevronLeft, ChevronRight } from "./Icons.jsx";

export default function Lightbox({ items, index, onClose, onChange }) {
  const item = items[index];

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onChange((index + 1) % items.length);
      if (e.key === "ArrowLeft") onChange((index - 1 + items.length) % items.length);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [index, items.length, onClose, onChange]);

  if (!item) return null;

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <button className="lightbox__btn lightbox__close" onClick={onClose} aria-label="Fechar">
        <CloseIcon />
      </button>
      {items.length > 1 && (
        <>
          <button
            className="lightbox__btn lightbox__prev"
            aria-label="Anterior"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index - 1 + items.length) % items.length);
            }}
          >
            <ChevronLeft />
          </button>
          <button
            className="lightbox__btn lightbox__next"
            aria-label="Próxima"
            onClick={(e) => {
              e.stopPropagation();
              onChange((index + 1) % items.length);
            }}
          >
            <ChevronRight />
          </button>
        </>
      )}
      <figure className="lightbox__fig" onClick={(e) => e.stopPropagation()}>
        <img src={item.imageUrl} alt={item.title} />
        <figcaption>
          <strong>{item.title}</strong>
          <span>{item.category}</span>
        </figcaption>
      </figure>
    </div>
  );
}
