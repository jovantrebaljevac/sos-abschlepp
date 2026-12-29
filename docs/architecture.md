# Arhitektura Faze 1 — Bez Admin Panela (Email + SMS Relay)

```mermaid
flowchart LR
    IOS["iPhone App (sos-abschlepp-ios)"] -->|"HTTPS /api/cases"| WEB["Javni sajt: sos-abschlepp-web (:3000)"]
    BROWSER["Korisnici na webu"] --> WEB
    WEB -->|"PUBLIC_SERVICE_KEY"| API["Relay Server: sos-abschlepp-api (:4000)"]
    API -->|"E-Mail sa slikama + potpisom + Maps link"| MAIL["Vlasnik Inbox (SMTP / Resend)"]
    API -->|"Kratak SMS alarm"| SMS["Vlasnik Mobilni (Seven.io)"]
```

* Nema izloženog admin/owner web panela niti baze podataka na internetu — maksimalna bezbednost na startu.
* Kada biznis naraste, lako se dodaje PostgreSQL baza na isti nemački VPS i zaštićeni interni softver iza VPN-a.
