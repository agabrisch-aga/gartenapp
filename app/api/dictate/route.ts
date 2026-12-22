import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { extractAnalysisText, isValidApiKey } from "@/lib/analyse";
import { dictationResultSchema } from "@/lib/dictation";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { getDecryptedUserApiKey } from "@/lib/user-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MISTRAL_MODEL = "mistral-small-latest";
const MISTRAL_URL = "https://api.mistral.ai/v1/chat/completions";

const requestSchema = z.object({
  transcript: z.string().trim().min(1),
  task: z.enum(["plant", "harvest", "journal", "reminder"]).optional(),
});

const systemPrompt = `Du extrahierst Garten-Aktionen aus Sprachtexten. Antworte ausschließlich mit einem JSON-Objekt ohne Markdown.
Verwende genau eines dieser Aufgaben-Felder: plant, harvest, journal, reminder.
Strukturen:
- plant: { "task": "plant", "name": string, "bedName": string, "plantedDate"?: string, "emoji"?: string }
- harvest: { "task": "harvest", "plantName": string, "date"?: string, "quantity": number, "notes"?: string }
- journal: { "task": "journal", "title": string, "content"?: string, "date"?: string, "plantName"?: string, "mood"?: string }
- reminder: { "task": "reminder", "title": string, "date"?: string, "type"?: "giessen"|"duengen"|"ernte"|"pflege"|"samen", "priority"?: "niedrig"|"normal"|"hoch" }
Datumsangaben immer als YYYY-MM-DD. Nutze das aktuelle Jahr, wenn kein Jahr genannt wird. quantity immer als Zahl. Wähle die passendste Aufgabe, wenn der Nutzer keine explizite Aufgabe nennt.`;

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const apiKey = await getDecryptedUserApiKey(auth.user.id);
    const parsed = requestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Bitte einen Text angeben." }, { status: 400 });
    }
    if (!isValidApiKey(apiKey)) {
      return NextResponse.json({ error: "Der hinterlegte Mistral-API-Key ist ungültig." }, { status: 400 });
    }

    const { transcript, task } = parsed.data;
    let response: Response;
    try {
      response = await fetch(MISTRAL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: MISTRAL_MODEL,
          max_tokens: 512,
          temperature: 0,
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `Aktuelles Datum: ${new Date().toISOString().slice(0, 10)}${task ? `\nBevorzugte Aufgabe: ${task}` : ""}\nSprachtext: ${transcript}`,
            },
          ],
        }),
      });
    } catch {
      return NextResponse.json({ error: "Mistral konnte nicht erreicht werden." }, { status: 502 });
    }

    if (!response.ok) {
      if (response.status === 401) {
        return NextResponse.json({ error: "Der Mistral-API-Key ist ungültig." }, { status: 401 });
      }
      if (response.status === 429) {
        return NextResponse.json({ error: "Das Mistral-Kontingent ist erschöpft." }, { status: 429 });
      }
      return NextResponse.json({ error: "Die Diktat-Analyse ist fehlgeschlagen." }, { status: 502 });
    }

    const data = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    } | null;
    const text = extractAnalysisText(data?.choices?.[0]?.message?.content);
    const jsonMatch = text?.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Mistral hat keine strukturierte Antwort zurückgegeben." }, { status: 502 });
    }

    let json: unknown;
    try {
      json = JSON.parse(jsonMatch[0]);
    } catch {
      return NextResponse.json({ error: "Die strukturierte Antwort war ungültig." }, { status: 502 });
    }

    const result = dictationResultSchema.safeParse(json);
    if (!result.success) {
      return NextResponse.json({ error: "Mistral hat eine ungültige Garten-Aktion zurückgegeben." }, { status: 502 });
    }
    return NextResponse.json({ result: result.data });
  } catch (error) {
    return errorResponse(error);
  }
}
