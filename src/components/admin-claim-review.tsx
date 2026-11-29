"use client";

// Actions de modération d'une demande de revendication (admin).
// Valider exige une preuve écrite, refuser exige un motif (contraintes aussi
// posées en base et dans l'Edge Function).

import { useState } from "react";
import { useRouter } from "next/navigation";

type Claim = {
  id: string;
  status: string;
  statusLabel: string;
  salonName: string;
  salonSlug: string;
  organizerName: string | null;
  websiteUrl: string | null;
  matchLabel: string;
  domainMatch: string;
  note: string | null;
  reviewedAt: string;
};

type Decision = "approve" | "reject" | "revoke";

export function ClaimReviewActions({ claims }: { claims: Claim[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(
    claims.filter((c) => ["email_verified", "pending", "approved"].includes(c.status)).map((c) => c.id)
  );
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const chosen = claims.filter((c) => selected.includes(c.id));
  const canApprove = chosen.length > 0 && chosen.every((c) => c.status === "email_verified");
  const canReject = chosen.length > 0 && chosen.every((c) => c.status === "email_verified" || c.status === "pending");
  const canRevoke = chosen.length > 0 && chosen.every((c) => c.status === "approved");

  async function decide(decision: Decision) {
    if ((decision === "approve" || decision === "reject") && !note.trim()) {
      setMessage(decision === "approve" ? "Indiquez la preuve retenue." : "Indiquez le motif du refus.");
      return;
    }
    const verb = decision === "approve" ? "Valider" : decision === "reject" ? "Refuser" : "Révoquer";
    if (!confirm(`${verb} ${chosen.length} fiche(s) ? Un e-mail part au demandeur.`)) return;
    setBusy(true);
    setMessage(null);
    const res = await fetch("/api/admin/claims", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision, claimIds: chosen.map((c) => c.id), note }),
    });
    const body = (await res.json().catch(() => ({}))) as { updated?: number; mailed?: number; error?: string };
    setBusy(false);
    if (res.ok) {
      setMessage(`${body.updated} fiche(s) mise(s) à jour, ${body.mailed} e-mail(s) envoyé(s).`);
      setNote("");
      router.refresh();
    } else {
      setMessage(`Échec : ${body.error ?? res.status}`);
    }
  }

  return (
    <div className="mt-4">
      <ul className="flex flex-col gap-2">
        {claims.map((c) => (
          <li key={c.id} className="flex flex-wrap items-start gap-3 rounded-md border border-border px-3 py-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-prune"
              checked={selected.includes(c.id)}
              onChange={(e) =>
                setSelected((prev) => (e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)))
              }
              aria-label={`Sélectionner ${c.salonName}`}
            />
            <div className="min-w-0 flex-1">
              <a href={`/salons/${c.salonSlug}`} target="_blank" rel="noopener" className="font-medium text-prune underline">
                {c.salonName}
              </a>
              <span className="ml-2 rounded bg-ivoire px-1.5 py-0.5 text-xs text-prune">{c.statusLabel}</span>
              <p className="mt-1 text-xs text-muted">
                <span className={c.domainMatch === "none" ? "text-error" : "text-success"}>{c.matchLabel}</span>
                {c.websiteUrl && (
                  <>
                    {" · "}
                    <a href={c.websiteUrl} target="_blank" rel="noopener" className="underline">
                      site officiel
                    </a>
                  </>
                )}
                {c.organizerName ? ` · organisateur en base : ${c.organizerName}` : ""}
              </p>
              {c.note && (
                <p className="mt-1 text-xs text-prune/80">
                  {c.status === "approved" ? "Preuve" : "Motif"} : {c.note} {c.reviewedAt ? `(${c.reviewedAt})` : ""}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {(canApprove || canReject || canRevoke || chosen.length > 0) && (
        <div className="mt-4 flex flex-col gap-3">
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Preuve retenue (pour valider) ou motif (pour refuser, révoquer)"
            className="w-full rounded-md border border-border px-3 py-2 text-sm text-prune"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !canApprove}
              onClick={() => decide("approve")}
              className="rounded-md bg-prune px-3 py-1.5 text-sm font-medium text-papier disabled:opacity-40"
              title={canApprove ? "" : "Seules les demandes à l'adresse confirmée peuvent être validées"}
            >
              Valider
            </button>
            <button
              type="button"
              disabled={busy || !canReject}
              onClick={() => decide("reject")}
              className="rounded-md border border-prune px-3 py-1.5 text-sm font-medium text-prune disabled:opacity-40"
            >
              Refuser
            </button>
            <button
              type="button"
              disabled={busy || !canRevoke}
              onClick={() => decide("revoke")}
              className="rounded-md border border-error px-3 py-1.5 text-sm font-medium text-error disabled:opacity-40"
            >
              Révoquer
            </button>
          </div>
        </div>
      )}
      {message && <p className="mt-2 text-sm text-prune">{message}</p>}
    </div>
  );
}
