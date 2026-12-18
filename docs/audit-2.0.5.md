# Audit 2.0.5 — miniature dei segnali nei moduli

Data: **10 dicembre 2026**.
Branch: `hotfix/lesson-sign-thumbnails`.

## Problema segnalato

Nella scheda di un modulo, alcune miniature della sezione “Segnaletica del modulo” uscivano dal riquadro. L’esempio indicato è il semaforo pedonale del modulo L08: l’immagine è molto alta e finiva sopra il nome del segnale e oltre la card. Nella pagina dei segnali la stessa immagine era corretta.

## Causa

`.sign-ref__art` è una griglia fissata a 64×64 px. La riga implicita della griglia era dimensionata sul contenuto: un’immagine alta 159×400 px, larga 58 px, produceva una riga alta circa 146 px. Il `height:100%` dell’immagine si risolveva quindi sulla riga, non sul riquadro, e l’immagine restava più alta della card.

Il problema riguardava tutte le miniature con immagini più alte che larghe, non solo L08. L’audit ha trovato overflow in L03, L04, L07, L08, L09, L10, L11 e L18.

## Correzione

In `assets/css/views.css`:

- `.sign-ref__art` dichiara `grid-template-columns:100%` e `grid-template-rows:100%`, così la riga coincide con il riquadro;
- `overflow:hidden` impedisce qualsiasi fuoriuscita residua;
- immagini e SVG interni usano `width:100%`, `height:100%`, `max-width:100%`, `max-height:100%` e `object-fit:contain`.

I segnali alti restano interamente visibili, centrati e contenuti nel riquadro.

## Verifica

- Tutti i 25 moduli, viewport desktop 1440×1000 e mobile 390×844: **0 miniature fuori dal riquadro**.
- Pagine Dashboard, Impara, Ripassa, Allenati, Esame, Progressi, Scenari e moduli campione: **0 immagini oltre il contenitore**.
- Scheda completa del semaforo pedonale: immagine 83×210 px dentro un contenitore 714×254 px, nessun overflow.
- La pagina dei segnali non è stata modificata.

## Test di regressione

Aggiunto a `tools/e2e.mjs` il test `miniature dei segnali contenute nei moduli`:

- visita tutti i 25 moduli a 390×844;
- forza il caricamento delle immagini lazy;
- misura il riquadro `.sign-ref__art` e il media interno;
- fallisce se un’immagine o un SVG supera il riquadro di oltre 1 px.

## Rilascio

Versione **2.0.5**, service worker `2.0.5-c29f31f09d`. Nessuna modifica a contenuti didattici, banca quiz, scenari, statistiche, storage o logica applicativa.
