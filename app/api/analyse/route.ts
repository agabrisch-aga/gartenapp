import { NextRequest, NextResponse } from "next/server";
import {
  extractAnalysisText,
  isValidApiKey,
  isValidImageSize,
  isSupportedImageType,
} from "@/lib/analyse";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { getDecryptedUserApiKey } from "@/lib/user-secrets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MISTRAL_MODEL = "mistral-small-latest";
const MISTRAL_URL = "https://api.mistral.ai/v1/chat/completions";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const apiKey = await getDecryptedUserApiKey(auth.user.id);
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Ungültiges Formular." }, { status: 400 });
    }

    const image = formData.get("image");
    if (!isValidApiKey(apiKey)) {
      return NextResponse.json({ error: "Der hinterlegte Mistral-API-Key ist ungültig." }, { status: 400 });
    }
    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Bitte ein Pflanzenbild auswählen." }, { status: 400 });
    }
    if (!isSupportedImageType(image.type)) {
      return NextResponse.json({ error: "Nur JPEG-, PNG- und WebP-Bilder werden unterstützt." }, { status: 400 });
    }
    if (!isValidImageSize(image.size)) {
      return NextResponse.json({ error: "Das Bild ist größer als 5 MB." }, { status: 400 });
    }

    const bytes = await image.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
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
          max_tokens: 1024,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Analysiere dieses Pflanzenbild. Erkenne die Pflanzenart, mögliche Krankheiten, Schädlinge oder Nährstoffmangel. Antworte auf Deutsch mit den Abschnitten Pflanzenart, mögliche Probleme und Empfehlungen. Die Analyse ersetzt keine fachliche Beurteilung.",
                },
                {
                  type: "image_url",
                  image_url: `data:${image.type};base64,${base64}`,
                },
              ],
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
      return NextResponse.json({ error: "Die Mistral-Analyse ist fehlgeschlagen." }, { status: 502 });
    }

    const data = (await response.json().catch(() => null)) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    } | null;
    const analysis = extractAnalysisText(data?.choices?.[0]?.message?.content);
    if (!analysis) {
      return NextResponse.json({ error: "Mistral hat keine Analyse zurückgegeben." }, { status: 502 });
    }
    return NextResponse.json({ analysis });
  } catch (error) {
    return errorResponse(error);
  }
}
