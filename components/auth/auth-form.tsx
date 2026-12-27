"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sprout } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";

type AuthFormProps = {
  mode: "login" | "register";
  demoLogin?: { email: string; password: string };
};

export function AuthForm({ mode, demoLogin }: AuthFormProps) {
  const registering = mode === "register";
  const { login, register } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gardenName, setGardenName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (registering && password !== confirmation) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }

    setSubmitting(true);
    try {
      if (registering) {
        await register({ email, password, displayName, gardenName });
      } else {
        await login(email, password);
      }
      router.replace("/");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Anfrage ist fehlgeschlagen.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-paper px-4 py-8 sm:flex sm:items-center sm:justify-center">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-[24px] border border-line bg-white shadow-sm lg:grid-cols-[0.9fr_1.1fr]">
        <section className="bg-forest p-8 text-white sm:p-10 lg:p-12">
          <div className="flex h-12 w-12 items-center justify-center rounded-[13px] bg-white/10 text-gold">
            <Sprout className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-8 font-sans text-3xl font-bold tracking-[-0.04em]">garten.</p>
          <h1 className="mt-4 font-sans text-3xl font-semibold leading-tight tracking-[-0.035em]">
            {registering ? "Dein Garten. Dein Bereich." : "Schön, dass du wieder da bist."}
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-sage">
            Beete, Aufgaben, Ernten und Notizen bleiben privat in deinem persönlichen Garten.
          </p>
        </section>

        <section className="p-6 sm:p-10 lg:p-12">
          <h2 className="font-sans text-3xl font-semibold text-forest">
            {registering ? "Konto erstellen" : "Anmelden"}
          </h2>
          <p className="mt-2 text-sm text-muted">
            {registering ? "Lege deinen persönlichen Gartenbereich an." : "Melde dich mit deinem Konto an."}
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {registering && (
              <>
                <Field label="Anzeigename">
                  <Input value={displayName} onChange={(event) => setDisplayName(event.target.value)} autoComplete="name" required maxLength={100} />
                </Field>
                <Field label="Gartenname">
                  <Input value={gardenName} onChange={(event) => setGardenName(event.target.value)} required maxLength={100} />
                </Field>
              </>
            )}
            <Field label="E-Mail-Adresse">
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required maxLength={254} />
            </Field>
            <Field label="Passwort">
              <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={registering ? "new-password" : "current-password"} required minLength={registering ? 12 : 1} maxLength={128} />
            </Field>
            {registering && (
              <Field label="Passwort wiederholen">
                <Input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" required minLength={12} maxLength={128} />
              </Field>
            )}
            {registering && <p className="text-xs leading-5 text-muted">Das Passwort muss mindestens 12 Zeichen lang sein.</p>}
            {error && <p role="alert" className="rounded-xl bg-terracotta/10 p-3 text-sm text-terracotta-dark">{error}</p>}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Bitte warten …" : registering ? "Konto und Garten anlegen" : "Anmelden"}
            </Button>
          </form>

          {demoLogin && (
            <div className="mt-5 rounded-xl border border-line bg-paper/70 p-4 text-center text-sm">
              <p className="font-semibold text-forest">Test mit:</p>
              <p className="mt-2 text-muted">E-Mail: <span className="font-medium text-forest">{demoLogin.email}</span></p>
              <p className="mt-1 text-muted">Passwort: <span className="font-medium text-forest">{demoLogin.password}</span></p>
              <p className="mt-3 text-xs leading-5 text-muted">Bitte keine echten API-Schlüssel oder Google-Zugänge im gemeinsamen Demo-Konto speichern.</p>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-muted">
            {registering ? "Bereits registriert?" : "Noch kein Konto?"}{" "}
            <Link href={registering ? "/login" : "/register"} className="font-semibold text-forest underline underline-offset-4">
              {registering ? "Anmelden" : "Konto erstellen"}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
