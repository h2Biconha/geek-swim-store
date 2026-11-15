"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { gsap } from "gsap";
import { useMotionEnabled } from "@/lib/use-motion-preference";

/** Explicit zoom works with mouse, touch and keyboard; no idle animation. */
export default function ProductZoom({ children, label }: { children: ReactNode; label: string }) {
  const [scale, setScale] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLDivElement>(null);
  const pan = useRef({ x: 0, y: 0 });
  const drag = useRef<{ id: number; x: number; y: number; panX: number; panY: number } | null>(null);
  const instructionId = useId();
  const motionEnabled = useMotionEnabled();

  useEffect(() => {
    const target = image.current;
    if (!target) return;
    pan.current = { x: 0, y: 0 };
    const tween = gsap.to(target, { scale, x: 0, y: 0, duration: motionEnabled ? 0.32 : 0, ease: "power3.out", overwrite: true });
    return () => { tween.kill(); };
  }, [scale, motionEnabled]);

  function move(x: number, y: number) {
    const bounds = viewport.current?.getBoundingClientRect();
    if (!bounds || !image.current) return;
    const photo = image.current.querySelector("img");
    const ratio = photo?.naturalWidth && photo.naturalHeight ? photo.naturalWidth / photo.naturalHeight : null;
    // Contained portrait photos occupy less than the viewport's full width.
    // Clamp to the visible photo so dragging cannot expose an empty canvas.
    const photoWidth = ratio ? Math.min(bounds.width, bounds.height * ratio) : bounds.width;
    const photoHeight = ratio ? Math.min(bounds.height, bounds.width / ratio) : bounds.height;
    const maxX = Math.max(0, (photoWidth * scale - bounds.width) / 2);
    const maxY = Math.max(0, (photoHeight * scale - bounds.height) / 2);
    pan.current = { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
    gsap.set(image.current, pan.current);
  }
  function begin(event: PointerEvent<HTMLDivElement>) {
    if (scale <= 1 || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    if (image.current) {
      gsap.killTweensOf(image.current);
      gsap.set(image.current, { scale });
    }
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: pan.current.x, panY: pan.current.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "true";
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    event.currentTarget.dataset.dragging = "false";
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (["+", "="].includes(event.key)) { event.preventDefault(); setScale(value => Math.min(3, value + 0.5)); }
    else if (event.key === "-") { event.preventDefault(); setScale(value => Math.max(1, value - 0.5)); }
    else if (event.key === "Home") { event.preventDefault(); setScale(1); move(0, 0); }
    else if (scale > 1 && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      move(pan.current.x + (event.key === "ArrowLeft" ? 40 : event.key === "ArrowRight" ? -40 : 0),
        pan.current.y + (event.key === "ArrowUp" ? 40 : event.key === "ArrowDown" ? -40 : 0));
    }
  }

  return <div className="product-zoom">
    <div ref={viewport} className="product-zoom-viewport" role="region" tabIndex={0}
      aria-label={`Imagem ampliada: ${label}`} aria-describedby={instructionId} data-zoomed={scale > 1}
      onDragStart={event => event.preventDefault()}
      onKeyDown={keyboard} onPointerDown={begin} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onPointerMove={event => {
        const start = drag.current;
        if (start?.id === event.pointerId) move(start.panX + event.clientX - start.x, start.panY + event.clientY - start.y);
      }}>
      <div ref={image} className="product-zoom-image">{children}</div>
    </div>
    <div className="product-zoom-toolbar" aria-label="Controles de ampliação">
      <button type="button" aria-label="Afastar imagem" disabled={scale === 1} onClick={() => setScale(value => Math.max(1, value - 0.5))}><Minus size={18}/></button>
      <output aria-live="polite" aria-label="Nível de zoom">{Math.round(scale * 100)}%</output>
      <button type="button" aria-label="Aproximar imagem" disabled={scale === 3} onClick={() => setScale(value => Math.min(3, value + 0.5))}><Plus size={18}/></button>
      <button type="button" className="zoom-reset" onClick={() => { setScale(1); move(0, 0); }}><RotateCcw size={15}/>Restaurar</button>
    </div>
    <p id={instructionId} className="product-zoom-hint">Amplie de 100% a 300% e arraste para explorar. No teclado: +, −, setas e Home.</p>
  </div>;
}
