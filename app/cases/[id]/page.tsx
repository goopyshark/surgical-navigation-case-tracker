"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import DeleteCaseButton from "../../components/DeleteCaseButton";
import { getSupabaseBrowser } from "../../lib/supabaseBrowser";
import type { SurgicalCase } from "../../lib/caseStorage";
import {
  mapDatabaseCase,
  type DatabaseCase,
} from "../../lib/caseMapper";

type UserRole = "administrator" | "editor" | "viewer";

export default function CaseDetailsPage() {
  const params = useParams();

  const id = Array.isArray(params.id)
    ? params.id[0]
    : params.id;

  const [surgicalCase, setSurgicalCase] =
    useState<SurgicalCase | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [role, setRole] = useState<UserRole | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);

  const canEdit =
    role === "administrator" || role === "editor";

  const canDelete = role === "administrator";

  // Retrieve the current user's role and approval status.
  useEffect(() => {
    let active = true;

    async function loadUserRole() {
      try {
        const supabase = getSupabaseBrowser();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (authError || !user) {
          setRole(null);
          return;
        }

        const { data: profile, error: profileError } =
          await supabase
            .from("user_profiles")
            .select("role, approval_status")
            .eq("id", user.id)
            .maybeSingle();

        if (!active) return;

        if (
          profileError ||
          profile?.approval_status !== "approved"
        ) {
          setRole(null);
          return;
        }

        if (
          profile.role === "administrator" ||
          profile.role === "editor" ||
          profile.role === "viewer"
        ) {
          setRole(profile.role);
        } else {
          setRole(null);
        }
      } catch (error) {
        console.error("Unable to retrieve user role:", error);

        if (active) {
          setRole(null);
        }
      } finally {
        if (active) {
          setRoleLoading(false);
        }
      }
    }

    void loadUserRole();

    return () => {
      active = false;
    };
  }, []);

  // Retrieve the surgical case from the database API.
  useEffect(() => {
    const controller = new AbortController();

    async function loadCase() {
      setLoading(true);
      setError("");
      setSurgicalCase(null);

      if (!id) {
        setError("Missing case ID.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `/api/cases/${encodeURIComponent(id)}`,
          {
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 404) {
          setLoading(false);
          return;
        }

        if (!response.ok) {
          setError(
            response.status === 401
              ? "Your session has expired. Please sign in again."
              : response.status === 403
                ? "You do not have permission to view this case."
                : "Unable to load case details. Please try again."
          );

          return;
        }

        const result: { case: DatabaseCase } =
          await response.json();

        if (!controller.signal.aborted) {
          setSurgicalCase(mapDatabaseCase(result.case));
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          console.error("Failed to load case:", cause);

          setError(
            "Unable to connect to the server. Please try again."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadCase();

    return () => controller.abort();
  }, [id]);

  // Shared page layout.
  const shell = (content: React.ReactNode) => (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <Navbar />

      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {content}
      </section>
    </main>
  );

  // Loading state.
  if (loading) {
    return shell(
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm text-slate-500">
        Loading case details...
      </div>
    );
  }

  // Error and case-not-found states.
  if (error || !surgicalCase) {
    return shell(
      <>
        <Link
          href="/cases"
          className="font-medium text-cyan-700 hover:underline"
        >
          ← Back to Cases
        </Link>

        <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold">
            {error ? "Unable to Load Case" : "Case Not Found"}
          </h1>

          <p className="mt-3 text-slate-500">
            {error ||
              "The requested surgical case could not be found."}
          </p>

          <Link
            href="/cases"
            className="mt-6 inline-block rounded-lg bg-cyan-600 px-6 py-3 font-semibold text-white hover:bg-cyan-700"
          >
            Return to Cases
          </Link>
        </div>
      </>
    );
  }

  // Format the case date for display.
  function formatDate(date: string) {
    if (!date) return "Not specified";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-US",
      {
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );
  }

  return shell(
    <>
      <Link
        href="/cases"
        className="font-medium text-cyan-700 hover:underline"
      >
        ← Back to Cases
      </Link>

      {/* Case header and role-based actions */}
      <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="border-l-4 border-cyan-500 pl-4 text-3xl font-bold md:text-4xl">
            {surgicalCase.name}
          </h1>

          <p className="mt-3 break-all text-slate-500">
            Case ID: {surgicalCase.id}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {roleLoading ? (
            <p className="text-sm text-slate-500">
              Checking permissions...
            </p>
          ) : (
            <>
              {/* Administrators and editors can edit cases. */}
              {canEdit && (
                <Link
                  href={`/cases/${encodeURIComponent(
                    surgicalCase.id
                  )}/edit`}
                  className="rounded-lg bg-cyan-600 px-5 py-3 text-center font-medium text-white transition hover:bg-cyan-700"
                >
                  Edit Case
                </Link>
              )}

              {/* Only administrators can delete cases. */}
              {canDelete && (
                <DeleteCaseButton
                  caseId={surgicalCase.id}
                  caseName={surgicalCase.name}
                />
              )}

              {/* Viewers have read-only access. */}
              {role === "viewer" && (
                <p className="rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm text-slate-500">
                  You have read-only access to surgical cases.
                </p>
              )}

              {!role && (
                <p className="text-sm text-slate-500">
                  Case modification permissions unavailable.
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Procedure and navigation information */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            Procedure Information
          </h2>

          <DetailRow
            label="Procedure"
            value={surgicalCase.procedure}
          />

          <DetailRow
            label="Region"
            value={surgicalCase.region}
          />

          <DetailRow
            label="Case Date"
            value={formatDate(surgicalCase.date)}
          />

          <DetailRow
            label="Duration"
            value={`${surgicalCase.duration} min`}
          />

          <DetailRow
            label="Status"
            value={surgicalCase.status}
          />
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold">
            Navigation / Robotics Information
          </h2>

          <DetailRow
            label="Technology Type"
            value={surgicalCase.type}
          />

          <DetailRow
            label="System Name"
            value={
              surgicalCase.systemName || "Not specified"
            }
          />

          <DetailRow
            label="Registration Method"
            value={
              surgicalCase.registrationMethod ||
              "Not specified"
            }
          />

          <DetailRow
            label="Navigation Accuracy"
            value={
              surgicalCase.accuracy !== ""
                ? `${surgicalCase.accuracy} mm`
                : "Not specified"
            }
          />
        </section>
      </div>

      {/* Technical issues */}
      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-bold">
          Technical Issues
        </h2>

        <p className="whitespace-pre-wrap leading-7 text-slate-600">
          {surgicalCase.technicalIssues ||
            "No technical issues were reported."}
        </p>
      </section>

      {/* Additional notes */}
      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-xl font-bold">
          Notes
        </h2>

        <p className="whitespace-pre-wrap leading-7 text-slate-600">
          {surgicalCase.notes ||
            "No additional notes were provided."}
        </p>
      </section>

      <footer className="mt-8 pb-6 text-xs text-slate-400">
        SNCT • For educational and simulation use only • Not
        for clinical decision-making
      </footer>
    </>
  );
}

// Reusable component for displaying individual case fields.
function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="border-b border-slate-100 py-3 last:border-b-0">
      <div className="text-sm text-slate-400">
        {label}
      </div>

      <div className="mt-1 font-medium">
        {value}
      </div>
    </div>
  );
}