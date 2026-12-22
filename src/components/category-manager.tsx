"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/app/dashboard/category-actions";
import { DESCRIPTION_MAX, NAME_MAX } from "@/lib/categories/validate";
import { Dialog, dialogButton } from "./dialog";

type EditableCategory = { id: number; name: string; description: string };

export function AddCategoryButton() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-dashed border-stone-300 px-3.5 py-1.5 text-sm font-medium text-subtle hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent dark:border-stone-600"
      >
        ＋ 카테고리 추가
      </button>
      {isOpen && <CategoryDialog onClose={() => setOpen(false)} />}
    </>
  );
}

export function EditCategoryButton({
  category,
  isSelected,
}: {
  category: EditableCategory;
  isSelected: boolean;
}) {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${category.name} 카테고리 수정·삭제`}
        className="rounded-full px-1.5 py-1.5 text-sm text-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        ⋯
      </button>
      {isOpen && (
        <CategoryDialog
          category={category}
          isSelected={isSelected}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

const field =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal focus-visible:outline-2 focus-visible:outline-accent";

// category가 없으면 추가, 있으면 수정·삭제.
function CategoryDialog({
  category,
  isSelected = false,
  onClose,
}: {
  category?: EditableCategory;
  isSelected?: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelDelete = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [isConfirming, setConfirming] = useState(false);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isConfirming) cancelDelete.current?.focus();
  }, [isConfirming]);

  async function send(action: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setSaving(true);
    setError(null);
    try {
      const result = await action();
      if (result.ok) return true;
      setError(result.error);
    } catch {
      setError("서버와 연결하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSaving(false);
    }
    return false;
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    const input = { name, description };
    const saved = await send(() =>
      category ? updateCategoryAction(category.id, input) : createCategoryAction(input),
    );
    if (saved) dialog.current?.close();
  }

  async function remove() {
    if (!category) return;
    if (!(await send(() => deleteCategoryAction(category.id)))) return;
    dialog.current?.close();
    // 보고 있던 카테고리를 지웠으면 전체 목록으로 옮긴다.
    if (isSelected) router.replace("/dashboard");
  }

  return (
    <Dialog
      ref={dialog}
      title={category ? "카테고리 수정" : "카테고리 추가"}
      onClose={onClose}
    >
      {isConfirming ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm break-keep">
            ‘{category?.name}’ 카테고리를 삭제할까요? 이 카테고리의 기사는 미분류가 돼요.
          </p>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              ref={cancelDelete}
              type="button"
              onClick={() => setConfirming(false)}
              disabled={isSaving}
              className={dialogButton.secondary}
            >
              취소
            </button>
            <button type="button" onClick={remove} disabled={isSaving} className={dialogButton.danger}>
              {isSaving ? "삭제 중…" : "삭제"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={save} className="mt-4 space-y-4">
          <label className="block text-sm font-medium">
            이름
            <input
              autoFocus
              required
              maxLength={NAME_MAX}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={field}
            />
          </label>
          <div>
            <label className="block text-sm font-medium">
              설명
              <textarea
                required
                rows={3}
                maxLength={DESCRIPTION_MAX}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className={field}
              />
            </label>
            <p className="mt-1 text-xs break-keep text-subtle">
              Claude가 기사를 분류할 때 이 설명을 기준으로 삼아요. 기존 기사에는 ‘전체
              재분류’를 눌러야 적용돼요.
            </p>
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            {category && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setConfirming(true);
                }}
                disabled={isSaving}
                className="mr-auto rounded text-sm font-medium text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                삭제
              </button>
            )}
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className={dialogButton.secondary}
            >
              취소
            </button>
            <button type="submit" disabled={isSaving} className={dialogButton.primary}>
              {isSaving ? "저장 중…" : "저장"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
