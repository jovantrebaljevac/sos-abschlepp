# SoS Abschlepp — Privates Abschlepp- & Parkraum-System (Next.js)

Digitalna platforma za privatno uklanjanje nepropisno parkiranih vozila u Berlinu sa sopstvenom flotom pauk vozila i placom (*Verwahrhof*).

## Pokretanje lokalno

```bash
npm install
npm run dev
```

Otvoriti `http://localhost:3000`.

## Moduli u MVP-u

- **`/`** — Javni sajt za Berlin (DE / SR toggle, provera ETA po opštini)
- **`/abgeschleppt`** — DSGVO-bezbedna pretraga vozila na placu po tablici (demo: `B-MW 4821`)
- **`/b2b`** — Ponuda i upitnik za *Hausverwaltungen* i firme
- **`/app`** — PWA prijava vozila (4 koraka: lokacija, foto-dokazi sa SHA-256 hashom, digitalni potpis za *Abtretung § 398 BGB*)
- **`/app/cases/[id]`** — Praćenje naloga uživo i štampa / PDF izveštaj
- **`/portal`** — B2B Portal za upravnike zgrada (lokacije, stanari/članovi, PDF arhiva)
- **`/dispatch`** — Dispečerski centar i *Verwahrhof* kasa (provera, dodela kamiona, prijava policiji u Berlinu, obračun ležarine)
- **`/driver`** — Mobilni prikaz za vozača pauka (navigacija, pre-tow slike, plac / *Leerfahrt*)
- **`/rechtliches`** — Pravni šabloni (*Impressum*, *DSGVO*, *Abtretung*)

## Produkcija (Supabase Frankfurt + PostgreSQL)

- Drizzle šema: `src/db/schema.ts`
- SQL migracija + RLS + privatni Storage bucket: `supabase/migrations/0001_init.sql`
- Lokalni MVP podaci se čuvaju u `.data/sos-abschlepp-db.json` kako bi svi tokovi radili odmah bez eksternih ključeva.
