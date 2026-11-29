"use client";

// Envoi commun des formulaires publics (contact, signalement, devis,
// revendication) vers les routes /api qui relaient l'Edge Function agoris-mail.
// Gère le délai minimal anti-robot et la traduction des codes d'erreur.

import { useEffect, useRef, useState } from "react";

export type PublicFormStatus = "idle" | "submitting" | "done";
export type PublicFormError = "invalid" | "rate_limited" | "generic";

export function usePublicForm(endpoint: string, resetKey?: unknown) {
  const startedAt = useRef<number>(0);
  const [status, setStatus] = useState<PublicFormStatus>("idle");
  const [error, setError] = useState<PublicFormError | null>(null);

  // Heure d'affichage du formulaire (ou de réouverture), pour le délai anti-robot.
  useEffect(() => {
    startedAt.current = Date.now();
  }, [resetKey]);

  async function submit(payload: Record<string, unknown>): Promise<boolean> {
    setError(null);
    setStatus("submitting");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload, elapsedMs: Date.now() - startedAt.current }),
      });
      if (res.ok) {
        setStatus("done");
        return true;
      }
      setError(res.status === 400 ? "invalid" : res.status === 429 ? "rate_limited" : "generic");
    } catch {
      setError("generic");
    }
    setStatus("idle");
    return false;
  }

  return { status, error, submit };
}

/** Champ piège : invisible pour les humains, rempli par les robots. */
export const HONEYPOT_NAME = "website";
