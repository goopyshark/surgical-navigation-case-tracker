"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type DeleteCaseButtonProps = {
  caseId: string;
  caseName: string;
  onDeleted?: (caseId: string) => void;
};

export default function DeleteCaseButton({
  caseId,
  caseName,
  onDeleted,
}: DeleteCaseButtonProps) {
  const router = useRouter();

  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (deleting) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${caseName}"? This action cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(
        `/api/cases/${encodeURIComponent(caseId)}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);

        setError(
          result?.error ||
            "Unable to delete the surgical case. Please try again."
        );

        return;
      }

      if (onDeleted) {
        onDeleted(caseId);
      } else {
        router.push("/cases");
        router.refresh();
      }
    } catch (cause) {
      console.error("Failed to delete case:", cause);

      setError(
        "Unable to connect to the server. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="rounded-lg border border-red-300 px-5 py-3 font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? "Deleting..." : "Delete Case"}
      </button>

      {error && (
        <p
          role="alert"
          className="max-w-xs text-sm text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}