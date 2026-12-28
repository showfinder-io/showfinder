"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type FollowUp = {
  triage: string;
  organizer_replied: boolean | null;
  needs_stand_builder: boolean | null;
  follow_note: string | null;
};

const TRIAGE: [string, string][] = [
  ["new", "À trier"],
  ["exhibitor", "Société qui veut un stand"],
  ["author", "Auteur"],
  ["visitor", "Visiteur"],
  ["unclear", "Trop vague"],
];

const toText = (v: boolean | null) => (v === null ? "" : v ? "oui" : "non");
const toValue = (v: string) => (v === "" ? null : v === "oui");
const fieldClass = "mt-1 w-full rounded-md border border-border bg-white px-2 py-1.5 text-sm text-prune";

export function RequestFollowUp({ id, initial }: { id: string; initial: FollowUp }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...initial, follow_note: initial.follow_note ?? "" });
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setState("idle");
  }

  async function save() {
    setState("saving");
    const res = await fetch(`/api/admin/exhibitor-requests/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    setState(res?.ok ? "saved" : "error");
    if (res?.ok) router.refresh();
  }

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs text-muted">
          Type de demande
          <select value={form.triage} onChange={(e) => set("triage", e.target.value)} className={fieldClass}>
            {TRIAGE.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-muted">
          L&apos;organisateur a répondu ?
          <select
            value={toText(form.organizer_replied)}
            onChange={(e) => set("organizer_replied", toValue(e.target.value))}
            className={fieldClass}
          >
            <option value="">On ne sait pas</option>
            <option value="oui">Oui</option>
            <option value="non">Non</option>
          </select>
        </label>
        <label className="text-xs text-muted">
          Cherche un standiste ?
          <select
            value={toText(form.needs_stand_builder)}
            onChange={(e) => set("needs_stand_builder", toValue(e.target.value))}
            className={fieldClass}
          >
            <option value="">On ne sait pas</option>
            <option value="oui">Oui</option>
            <option value="non">Non</option>
          </select>
        </label>
      </div>
      <label className="mt-3 block text-xs text-muted">
        Note
        <textarea
          value={form.follow_note}
          onChange={(e) => set("follow_note", e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="Appel, surface, budget, suite donnée"
          className={fieldClass}
        />
      </label>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={state === "saving"}
          className="rounded-md bg-prune px-3 py-1.5 text-sm font-medium text-papier disabled:opacity-40"
        >
          Enregistrer
        </button>
        <span role="status" className={`text-sm ${state === "error" ? "text-error" : "text-muted"}`}>
          {state === "saved" ? "Enregistré." : state === "error" ? "Échec de l'enregistrement." : ""}
        </span>
      </div>
    </div>
  );
}
