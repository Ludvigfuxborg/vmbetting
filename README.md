# Tips Fotbolls-VM 2026 (familjeapp)

Mobil-först webbapp för ett privat familje-tips till fotbolls-VM 2026. Frontend: **Vite + React + TypeScript + React Router**. Backend: **Supabase (Postgres + Row Level Security + Edge Functions)**. Mejl via **Resend** skickas endast från Edge Functions.

## Lokalkörning

1. Installera beroenden:

```bash
npm install
```

2. Kopiera miljövariabler:

```bash
cp .env.example .env
```

Fyll i:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

3. Starta dev-server:

```bash
npm run build
npm run dev
```

## Supabase: skapa projekt

1. Skapa ett nytt Supabase-projekt på `https://supabase.com`.
2. Under **Project Settings → API**, kopiera:
   - Project URL → `VITE_SUPABASE_URL`
   - `anon` public key → `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → används **endast** som Supabase secret (aldrig i frontend).

## SQL: migreringar och seed

### Alternativ A: Supabase CLI (rekommenderat)

```bash
supabase link --project-ref <din-project-ref>
supabase db reset
```

`supabase db reset` kör migreringar och `supabase/seed.sql` om du konfigurerat seed i `supabase/config.toml` (se Supabase-dokumentationen för `config.toml` + `db.seed`).

### Alternativ B: SQL Editor i dashboard

1. Kör innehållet i `supabase/migrations/20260514120000_init.sql`.
2. Kör `supabase/migrations/20260515130000_simulator_flow.sql` (nya tabeller + leaderboard-kolumner).
3. Kör därefter `supabase/seed.sql`.

Seed skapar alla lag och gruppspelsmatcher (används inte längre i deltagarflödet, men finns kvar i databasen).

## Edge Functions: secrets och deploy

Sätt secrets i Supabase (CLI exempel):

```bash
supabase secrets set \
  SUPABASE_SERVICE_ROLE_KEY="<service_role>" \
  ADMIN_PASSWORD="<starkt-lösenord>" \
  RESEND_API_KEY="<resend>" \
  ADMIN_EMAIL="ludvigfuxborg@gmail.com" \
  FROM_EMAIL="VM-tips <onboarding@resend.dev>" \
  ADMIN_JWT_SECRET="<minst-32-tecken-slump>"
```

Noteringar:

- `SUPABASE_SERVICE_ROLE_KEY` följer ofta med i Edge-runtime som secret, men sätts ändå explicit om din miljö kräver det.
- `FROM_EMAIL` måste vara en domän/adress du får skicka ifrån i Resend.
- `ADMIN_JWT_SECRET` rekommenderas (minst ~32 tecken). Om den saknas signeras admin-JWT med en härledning från `ADMIN_PASSWORD` (sämre rotationsbeteende).

Deploy:

```bash
supabase functions deploy submit-prediction
supabase functions deploy admin-login
supabase functions deploy admin-save-results
supabase functions deploy recalculate-leaderboard
supabase functions deploy export-submissions
supabase functions deploy admin-fetch
```

I `supabase/config.toml` är `verify_jwt = false` för dessa funktioner så de går att anropa med anon-nyckel + (för admin) signerad admin-token.

## Vercel

Miljövariabler i Vercel (Production/Preview):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Deploy:

1. Koppla GitHub-repo till Vercel.
2. Välj **Vite** preset (eller `npm run build` som build command, `dist` som output).
3. Lägg in miljövariablerna ovan.

Repo innehåller `vercel.json` med SPA-rewrite till `index.html`.

## Deltagarflöde (simulator)

1. Namn → 2. Gruppspel (ranka A–L) → 3. Välj 8 bästa grupptreor → 4–8. Tippa vinnare per slutspelsrunda (16-dels → final) → 9. Bonus → 10. Granska & skicka in.

16-delsfinal genereras automatiskt från grupptips + valda grupptreor enligt deterministisk mall i `src/lib/bracket.ts` (dokumenterad i kod).

## Poängmodell (kort)

- Grupposition: 1p per lag på exakt rätt placering i gruppen.
- Slutspel (lag som når rundan, inte exakt matchplacering): 16-dels 1p, åttondel 2p, kvartsfinal 4p, semifinal 6p, final 8p per rätt lag.
- Medaljer: 10p per rätt medalj (guld/silver/brons, exakt plats).
- Bonus: 5p vardera för Sveriges första målskytt och skytteligavinnare (trim + case-insensitive).
- Utslagsfrågan (skytteligamål): påverkar **inte** totalpoäng, endast rankning vid lika.

## Testa

### Publik del

1. Öppna `/` och kontrollera leaderboard (tom tills någon skickat in).
2. Gå till `/tippa` och skicka in ett komplett tips.
3. Bekräfta `/tack` och att tipset inte kan ändras (nytt tips skapar ny rad).

### Admin

1. Gå till `/admin`, logga in med `ADMIN_PASSWORD`.
2. Under **Resultat**, fyll i faktiska resultat och spara.
3. Under **Leaderboard**, kör **Räkna om leaderboard** och kontrollera poänglogg på en deltagare i **Inskickade tips**.

### Mejl

1. Sätt `RESEND_API_KEY`, `ADMIN_EMAIL`, `FROM_EMAIL`.
2. Skicka in ett tips och verifiera att mejl kommer fram (eller att `email_error` loggas men tipset sparas).

## Manuell test-checklista (från kravspecen)

1. Skicka in en deltagare.
2. Skicka in två deltagare med samma namn.
3. Verifiera att båda syns separat på leaderboard.
4. Verifiera att tips är låst efter inskick (ingen edit i appen).
5. Verifiera att ofullständigt tips blockeras (servervalidering).
6. Verifiera admin-inloggning.
7. Mata in faktiska gruppositioner.
8. Mata in faktiska gruppspelsresultat.
9. Mata in faktiska slutspelslag.
10. Mata in medaljörer.
11. Mata in bonusresultat.
12. Kör omberäkning av leaderboard.
13. Dubbelkolla poäng manuellt för minst en deltagare.
14. Verifiera mejl till `ludvigfuxborg@gmail.com`.
15. Kör `npm run build`.
16. Bekräfta inga TypeScript-fel.
17. Deploy till Vercel.
18. Testa publika URL:en på mobil.

## Kartläggning av Edge Functions

- `submit-prediction`: validerar payload, skriver allt till Postgres, försöker maila via Resend, sätter `email_sent` / `email_error`.
- `admin-login`: jämför lösenord mot `ADMIN_PASSWORD`, returnerar JWT för admin-anrop.
- `admin-save-results`: skriver om alla `actual_*`-tabeller (service role).
- `recalculate-leaderboard`: räknar om poäng för alla inskickade deltagare, uppdaterar `leaderboard`, skriver `scoring_logs`.
- `export-submissions`: CSV-export av deltagare (admin).
- `admin-fetch`: läser inskickade tips + faktiska resultat för admin-UI (RLS blockerar annars).

## Återstående manuellt arbete

- Skapa Supabase-projekt, kör SQL, deploya funktioner, sätt secrets.
- Sätt Vercel env vars och deploya.
- Verifiera Resend-domän/avsändare i produktion.
