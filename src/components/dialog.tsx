"use client";

import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef } from "react";

const base =
  "inline-flex h-9 items-center rounded-lg text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50";

// ui.md 5장 버튼
export const dialogButton = {
  primary: `${base} bg-accent px-4 text-accent-foreground hover:bg-indigo-600 dark:hover:bg-indigo-300`,
  secondary: `${base} border border-border bg-surface px-3.5 text-foreground hover:bg-stone-50 dark:hover:bg-stone-800`,
  danger: `${base} bg-danger px-4 text-white hover:opacity-90`,
};

// 열리면서 마운트한다. <dialog>가 Esc 닫기와, close() 후 연 버튼으로의 포커스 복귀를 처리한다.
export function Dialog({
  ref,
  title,
  onClose,
  children,
}: {
  ref: Ref<HTMLDialogElement>;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const element = useRef<HTMLDialogElement>(null);
  useImperativeHandle(ref, () => element.current!, []);
  useEffect(() => {
    if (!element.current?.open) element.current?.showModal();
  }, []);

  return (
    <dialog
      ref={element}
      onClose={onClose}
      aria-label={title}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-border bg-surface p-5 text-left text-foreground backdrop:bg-black/40"
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}
