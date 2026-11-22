import { useState } from "react";
import Lightbox from "./Lightbox.jsx";

/** Grade em colunas (masonry) com lightbox. */
export default function Gallery({ items }) {
  const [current, setCurrent] = useState(null);

  return (
    <>
      <div className="gallery">
        {items.map((item, i) => (
          <button
            key={item.id}
            className="gallery__item"
            onClick={() => setCurrent(i)}
            aria-label={`Ampliar: ${item.title}`}
          >
            <img src={item.imageUrl} alt={item.title} loading="lazy" />
            <span className="gallery__cap">
              <b>{item.title}</b>
              <small>{item.category}</small>
            </span>
          </button>
        ))}
      </div>

      {current !== null && (
        <Lightbox
          items={items}
          index={current}
          onChange={setCurrent}
          onClose={() => setCurrent(null)}
        />
      )}
    </>
  );
}
