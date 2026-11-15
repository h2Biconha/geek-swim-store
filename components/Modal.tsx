"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export default function Modal({
  title,
  onClose,
  children,
  className = "",
  initialFocusSelector,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  initialFocusSelector?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const [closing,setClosing]=useState(false);
  useEffect(() => {
    const dialog = ref.current;
    const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    if(initialFocusSelector)dialog?.querySelector<HTMLElement>(initialFocusSelector)?.focus({preventScroll:true});
    document.body.style.overflow = "hidden";
    return () => {
      if(timer.current)clearTimeout(timer.current);
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if(opener?.isConnected)opener.focus({preventScroll:true});
    };
  }, [initialFocusSelector]);
  function close(){if(timer.current||closing)return;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){onClose();return;}setClosing(true);timer.current=setTimeout(onClose,160);}
  return (
    <dialog
      ref={ref}
      className={`store-modal ${className}`}
      aria-label={title}
      data-state={closing?"closing":"open"}
      onCancel={event=>{event.preventDefault();close();}}
      onClick={(event) => {
        if(event.target!==event.currentTarget)return;
        const box=event.currentTarget.getBoundingClientRect();
        if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)close();
      }}
    >
      <div className="modal-top">
        <span className="eyebrow">{title}</span>
        <button type="button" className="icon-button" aria-label="Fechar" disabled={closing} onClick={close}>
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
