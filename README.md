# Garten-App

Eine Garten-Verwaltungs-App mit Next.js, Tailwind CSS und PostgreSQL.

## MVP

- Dashboard mit Überblick
- Beete und Pflanzen verwalten
- Pflanz-Tagebuch
- Erinnerungen für Gießen, Düngen und Pflege

## Tech-Stack

- Next.js (App Router) und TypeScript
- Tailwind CSS
- PostgreSQL mit Drizzle ORM
- Neon-kompatible Connection-String-Konfiguration

## Lokal starten

```bash
npm install
cp .env.example .env.local
npm run dev
```

Öffne [http://localhost:3000](http://localhost:3000).

## Datenbank

Der connection string wird über `DATABASE_URL` konfiguriert. Migrations werden mit Drizzle Kit erzeugt:

```bash
npm run db:generate
npm run db:migrate
```
