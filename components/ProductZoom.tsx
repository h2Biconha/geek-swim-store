"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";

type Camera = { scale: number; x: number; y: number };
type Point = { x: number; y: number };
type Gesture = { origin: Point; camera: Camera; distance: number; moved: boolean; pinched?: boolean };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export default function ProductZoom({ children, label, previewSrc, index = 0, count = 1, onPrevious, onNext, onSelect }: {
  children: ReactNode; label: string; index?: number; count?: number;
  previewSrc?: string;
  onPrevious?: () => void; onNext?: () => void;
  onSelect?: (index: number) => void;
}) {
  const [scale, setScale] = useState(1);
  const [ready, setReady] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLDivElement>(null);
  const camera = useRef<Camera>({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, Point>());
  const followMouse = useRef(false);
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef<{ time: number; point: Point } | null>(null);
  const instructionId = useId();

  function apply(next: Camera) {
    const box = viewport.current?.getBoundingClientRect();
    if (!box || !image.current) return;
    const photo = image.current.querySelector("img");
    const ratio = photo?.naturalWidth && photo.naturalHeight ? photo.naturalWidth / photo.naturalHeight : box.width / box.height;
    const photoWidth = Math.min(box.width, box.height * ratio);
    const photoHeight = Math.min(box.height, box.width / ratio);
    const s = Math.max(1, Math.min(3, next.scale));
    const maxX = Math.max(0, (photoWidth * s - box.width) / 2);
    const maxY = Math.max(0, (photoHeight * s - box.height) / 2);
    const current = { scale: s, x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) };
    camera.current = current;
    image.current.style.transform = `translate3d(${current.x}px, ${current.y}px, 0) scale(${current.scale})`;
    viewport.current!.dataset.zoomed = String(s > 1);
    setScale(s);
  }
  function local(point: Point) {
    const box = viewport.current!.getBoundingClientRect();
    return { x: point.x - box.left - box.width / 2, y: point.y - box.top - box.height / 2 };
  }
  function zoomTo(nextScale: number, point: Point = { x: 0, y: 0 }) {
    const previous = camera.current;
    const s = Math.max(1, Math.min(3, nextScale));
    const ratio = s / previous.scale;
    apply({ scale: s, x: point.x - (point.x - previous.x) * ratio, y: point.y - (point.y - previous.y) * ratio });
  }
  function resetGesture() {
    const points = [...pointers.current.values()];
    if (!points.length) { gesture.current = null; return; }
    gesture.current = { origin: points.length > 1 ? midpoint(points[0], points[1]) : points[0], camera: { ...camera.current }, distance: points.length > 1 ? distance(points[0], points[1]) : 0, moved: false };
  }

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    function wheel(event: WheelEvent) {
      event.preventDefault();
      followMouse.current = false;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element!.clientHeight : 1);
      zoomTo(camera.current.scale * Math.exp(-delta * .002), local({ x: event.clientX, y: event.clientY }));
    }
    const observer = new ResizeObserver(() => apply(camera.current));
    observer.observe(element);
    element.addEventListener("wheel", wheel, { passive: false });
    return () => { observer.disconnect(); element.removeEventListener("wheel", wheel); };
    // Each mounted photo owns its camera; refs keep native handlers current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    followMouse.current = false;
    pointers.current.set(event.pointerId, local({ x: event.clientX, y: event.clientY }));
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = String(camera.current.scale > 1);
    resetGesture();
    if (pointers.current.size > 1) lastTap.current = null;
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && !pointers.current.size && followMouse.current && camera.current.scale > 1) {
      const box = viewport.current!.getBoundingClientRect();
      const photo = image.current?.querySelector("img");
      const ratio = photo?.naturalWidth && photo.naturalHeight ? photo.naturalWidth / photo.naturalHeight : box.width / box.height;
      const width = Math.min(box.width, box.height * ratio), height = Math.min(box.height, box.width / ratio);
      const point = local({ x: event.clientX, y: event.clientY });
      const maxX = Math.max(0, (width * camera.current.scale - box.width) / 2);
      const maxY = Math.max(0, (height * camera.current.scale - box.height) / 2);
      apply({ scale: camera.current.scale, x: -Math.max(-1, Math.min(1, point.x * 2 / width)) * maxX, y: -Math.max(-1, Math.min(1, point.y * 2 / height)) * maxY });
      return;
    }
    if (!pointers.current.has(event.pointerId)) return;
    const point = local({ x: event.clientX, y: event.clientY });
    pointers.current.set(event.pointerId, point);
    const start = gesture.current;
    if (!start) return;
    const points = [...pointers.current.values()];
    if (points.length > 1 && start.distance > 0) {
      start.moved = true;
      const center = midpoint(points[0], points[1]);
      const s = Math.max(1, Math.min(3, start.camera.scale * distance(points[0], points[1]) / start.distance));
      const ratio = s / start.camera.scale;
      apply({ scale: s, x: center.x - (start.origin.x - start.camera.x) * ratio, y: center.y - (start.origin.y - start.camera.y) * ratio });
    } else if (points.length === 1) {
      const dx = point.x - start.origin.x, dy = point.y - start.origin.y;
      if (Math.hypot(dx, dy) > 6) start.moved = true;
      if (start.camera.scale > 1) apply({ ...start.camera, x: start.camera.x + dx, y: start.camera.y + dy });
    }
  }
  function end(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const start = gesture.current;
    const point = local({ x: event.clientX, y: event.clientY });
    const single = pointers.current.size === 1;
    pointers.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = "false";
    if (event.type === "pointerup" && single && start && !start.pinched && start.distance === 0) {
      const dx = point.x - start.origin.x, dy = point.y - start.origin.y;
      if (start.camera.scale === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) onNext?.(); else onPrevious?.();
      } else if (event.pointerType === "mouse" && !start.moved) {
        const nextScale = camera.current.scale > 1 ? 1 : 2;
        zoomTo(nextScale, point);
        followMouse.current = nextScale > 1;
      } else if (event.pointerType !== "mouse" && !start.moved) {
        const tap = lastTap.current;
        if (tap && Date.now() - tap.time < 320 && distance(point, tap.point) < 32) {
          zoomTo(camera.current.scale > 1 ? 1 : 2, point);
          lastTap.current = null;
        } else lastTap.current = { time: Date.now(), point };
      }
    }
    resetGesture();
    if ((start?.distance || start?.pinched) && gesture.current) gesture.current.pinched = true;
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const current = camera.current;
    followMouse.current = false;
    if (["Enter", " "].includes(event.key)) { event.preventDefault(); zoomTo(current.scale > 1 ? 1 : 2); }
    else if (["+", "="].includes(event.key)) { event.preventDefault(); zoomTo(current.scale + .5); }
    else if (event.key === "-") { event.preventDefault(); zoomTo(current.scale - .5); }
    else if (event.key === "Home" || event.key === "0") { event.preventDefault(); apply({ scale: 1, x: 0, y: 0 }); }
    else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
      event.preventDefault();
      if (current.scale === 1) { if (event.key === "ArrowLeft") onPrevious?.(); else if (event.key === "ArrowRight") onNext?.(); }
      else apply({ ...current, x: current.x + (event.key === "ArrowLeft" ? 60 : event.key === "ArrowRight" ? -60 : 0), y: current.y + (event.key === "ArrowUp" ? 60 : event.key === "ArrowDown" ? -60 : 0) });
    }
  }
  return <div className="product-zoom">
    <div ref={viewport} className="product-zoom-viewport" role="region" tabIndex={0}
      aria-label={`Imagem ampliada: ${label}`} aria-describedby={instructionId} aria-busy={Boolean(previewSrc) && !ready} data-zoomed={scale > 1}
      onDragStart={event => event.preventDefault()} onKeyDown={keyboard}
      onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <div ref={image} className="product-zoom-image" onLoadCapture={() => { setReady(true); apply(camera.current); }}>
        {previewSrc && !ready && <div className="product-zoom-preview" aria-hidden="true" style={{backgroundImage:`url(${JSON.stringify(previewSrc)})`}}/>}
        {children}
      </div>
    </div>
    {previewSrc && !ready && <span className="zoom-loading" role="status"><span className="sr-only">Carregando foto em alta resolução</span></span>}
    {count > 1 && <>
      <button type="button" className="zoom-side zoom-previous" aria-label="Foto anterior" onClick={onPrevious}><ChevronLeft size={22}/></button>
      <button type="button" className="zoom-side zoom-next" aria-label="Próxima foto" onClick={onNext}><ChevronRight size={22}/></button>
    </>}
    <div className="zoom-photo-navigation" aria-label="Escolher foto ampliada">
      {Array.from({ length: count }, (_, n) => <button key={n} type="button" aria-label={`Foto ${n + 1}`} aria-pressed={n === index} onClick={() => onSelect?.(n)}><span/></button>)}
      <span className="zoom-photo-count sr-only" aria-live="polite">{index + 1} / {count}</span>
    </div>
    <button type="button" className="zoom-toggle" aria-label={scale > 1 ? "Ver imagem inteira" : "Ampliar detalhes"} onClick={() => { followMouse.current = false; zoomTo(camera.current.scale > 1 ? 1 : 2); }}>{scale > 1 ? <ZoomOut size={21}/> : <ZoomIn size={21}/>}</button>
    <output className="sr-only" aria-live="polite" aria-label="Nível de zoom">{Math.round(scale * 100)}%</output>
    <p id={instructionId} className="sr-only">Clique para ampliar e mova o mouse para explorar. No celular, use dois dedos para ampliar e arraste a foto, ou deslize para trocar. No teclado: Enter amplia, mais e menos ajustam o zoom, setas movem a imagem ou trocam a foto, zero restaura e Escape fecha.</p>
  </div>;
}
