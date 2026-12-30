# SoS Abschlepp — Javni Sajt + iPhone App + Android App + Email/SMS Relay

Čist, bezbedan sistem za početak rada u Berlinu **bez baze podataka i bez admin/owner web panela izloženog internetu**:

1. **`sos-abschlepp-web` (`:3000`)** — Javni sajt za korisnike (`/` početna, `/app` prijava u 3 koraka, `/b2b` upit za upravnike zgrada, `/abgeschleppt` 24/7 kontakt placa).
2. **`sos-abschlepp-ios` (`SoSAbschlepp.xcodeproj`)** — Nativna iPhone SwiftUI aplikacija za korisnike (registracija/prijava, kamera sa GPS/EXIF metapodacima, tablica, digitalni potpis prstom za *Abtretung § 398 BGB*, i 24/7 poziv placa).
3. **`sos-abschlepp-android`** — Nativna Android (Kotlin + Jetpack Compose) aplikacija za Android Studio (`de.sosabschlepp.berlin.app`) sa istim tokom prijave, EXIF GPS/vremenom, digitalnim potpisom, A4 PDF potvrdom i pretragom tablica.
4. **`sos-abschlepp-api` (`:4000`)** — Lagani „poštar“ server: prima prijavu, računa SHA-256 hashove slika, pakuje sve slike + potpis + Google Maps link i šalje **E-Mail (SMTP/Resend)** i **SMS (Seven.io)** pravo vlasniku.
   * Lokalno na MacBook-u (dok nema SMTP ključeva), svaka poslata prijava čuva pregled mejla u `sos-abschlepp-api/.outbox/BER-*.html` da možeš odmah da je otvoriš u Safariju!

---

## Pokretanje lokalno na MacBook-u

```bash
cd ~/.gemini/antigravity/scratch/sos-abschlepp
npm run install:all
npm run dev
```

* Dokumentacija projekta se nalazi u `docs/` (`architecture.md`, vodič za Berlin i plan lansiranja).

## Podizanje na nemački VPS (Hetzner / Netcup / IONOS)

```bash
cp .env.docker.example .env
docker compose up -d --build
```
