# Update-bundel 7: bereik meten + aanmelden voor de nieuwsbrief

## Wat doet deze update
- Onder elk artikel en op de startpagina staat nu een blok "Mis geen analyse" met het aanmeldformulier van je Substack.
- De app telt anoniem: bezoekers per dag, nieuwe bezoekers, installaties op het beginscherm, openingen vanaf het beginscherm, gelezen artikelen en de bron (TikTok, X, Google, enz.).
- In /beheer.html staat een nieuw tabblad **Bereik** met deze cijfers over 7, 30 of 90 dagen.
- De privacyverklaring is bijgewerkt (bezoekersaantallen en Substack-formulier).

## Bestanden (zelfde plek in je repository, dus NIET als map uploaden)
- public/index.html (vervangen)
- public/beheer.html (vervangen)
- netlify/functions/beheer.mjs (vervangen)
- netlify/functions/teller.mjs (nieuw)
- netlify/lib/statistiek.mjs (nieuw)

Upload ze in één commit, dan kost het één deploy.

## Na het online zetten
1. Log één keer in op app.hetalternatievegeluid.nl/beheer.html op elk toestel en elke browser die je zelf gebruikt.
   Dan tellen je eigen bezoeken niet mee. Op de iPhone-app vanaf je beginscherm: open één keer
   app.hetalternatievegeluid.nl/#niet-tellen (terugdraaien: #wel-tellen).
2. Gebruik voortaan links met een bron, zodat je ziet waar lezers vandaan komen:
   - TikTok-bio:  https://app.hetalternatievegeluid.nl/?bron=tiktok
   - X-bio:       https://app.hetalternatievegeluid.nl/?bron=x
   - Instagram:   https://app.hetalternatievegeluid.nl/?bron=instagram
   - YouTube:     https://app.hetalternatievegeluid.nl/?bron=youtube
   De toevoeging ?bron=… verdwijnt vanzelf uit de adresbalk.
