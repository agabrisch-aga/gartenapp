import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .max(254, "E-Mail-Adresse ist zu lang.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Bitte eine gültige E-Mail-Adresse eingeben.")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(12, "Das Passwort muss mindestens 12 Zeichen lang sein.")
  .max(128, "Das Passwort darf höchstens 128 Zeichen lang sein.");

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1, "Name ist erforderlich.").max(100, "Name ist zu lang."),
  gardenName: z.string().trim().min(1, "Gartenname ist erforderlich.").max(100, "Gartenname ist zu lang."),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Passwort ist erforderlich.").max(128, "Passwort ist zu lang."),
});

export const apiKeyUpdateSchema = z.object({
  apiKey: z.string().trim().min(10, "Bitte einen gültigen Mistral-API-Key eingeben.").max(200, "API-Key ist zu lang."),
});
