# Plan: Web Code Editor z lokalnymi plikami, live collab i lokalnym runnerem

Kompletny plan techniczny — można wkleić w nowej sesji jako brief.

---

## 1. Kluczowe decyzje architektoniczne

**Filozofia: thin server, fat client.** Serwer robi tylko 3 rzeczy:
1. Hostuje statyczne pliki PWA (HTML/JS/CSS)
2. WebRTC signaling (wymiana SDP/ICE — kilkanaście kilobajtów na sesję)
3. Opcjonalny TURN relay (gdy P2P nie przejdzie przez NAT)

**Nic poza tym** — żadnych plików userów, żadnej bazy kodu, żadnych sesji edycji w bazie. Pliki żyją na dysku usera, stan kolaboracji żyje w przeglądarkach uczestników.

## 2. Dostęp do lokalnych plików

| Platforma | Mechanizm | Status |
|---|---|---|
| Chrome / Edge / Opera (desktop) | **File System Access API** (`showDirectoryPicker`) | Pełne wsparcie — read/write z permission prompt |
| Safari / Firefox | **OPFS** (Origin Private File System) + drag-and-drop import/export | Fallback — pliki kopiowane do sandboxa przeglądarki |
| iOS / Android | PWA + OPFS + Web Share Target | Działa, ale bez bezpośredniego dostępu do folderów systemowych |
| Wszędzie (opcja premium) | **Native helper** (małe Tauri/Electron app) udostępniające folder przez localhost WebSocket | Dla użytkowników którzy chcą pełnego dostępu na Safari/Firefox |

**Strategia:** wykrywaj capability runtime, pokazuj userowi co aplikacja może na jego platformie. Domyślnie File System Access API, fallback do OPFS.

## 3. Stack techniczny

- **Frontend framework:** React + Vite (PWA z service workerem do offline)
- **Editor:** **Monaco Editor** (silnik VSCode) — najlepsze wsparcie dla TypeScript, syntax highlighting, IntelliSense
- **Stan + collab:** **Yjs** (CRDT) + `y-monaco` binding + `y-webrtc` provider — natywne live cursors, presence, undo/redo per-user
- **Transport collab:** **WebRTC DataChannel** (P2P, mesh do ~6 osób); signaling przez własny mały WebSocket server
- **Lokalny runner kodu:**
  - **WebContainers** (StackBlitz) — Node.js + npm w przeglądarce (Chrome/Edge)
  - **Pyodide** — Python w WASM
  - **Sandpack** lub własny iframe sandbox — HTML/CSS/JS preview
  - Dla innych języków: opcjonalny lokalny helper przez WebSocket
- **PWA:** Workbox, manifest, installable na desktop i mobile
- **Auth (minimalna):** tylko nick + room ID. Opcjonalnie magic link przez email jeśli userzy chcą trwałe roomy

## 4. Architektura kolaboracji (Yjs + WebRTC)

```
[User A browser]  <--WebRTC DataChannel-->  [User B browser]
       ↓ signaling                                  ↓ signaling
       └──────► [Signaling Server] ◄───────────────┘
                  (tylko SDP/ICE exchange)
```

- Każdy plik = osobny Yjs `Y.Doc`
- Zmiany propagują się jako CRDT updates (~bajty na keystroke)
- Live cursors / selections / nicki przez Yjs Awareness API
- Konflikty rozwiązywane automatycznie (CRDT)
- Persystencja: każdy klient zapisuje plik na swoim dysku po debounce (np. 500ms ciszy)

**Source of truth:** plik na dysku hosta sesji. Yjs doc jest efemeryczny — gdy wszyscy się rozłączą, znika. Następne otwarcie pliku = nowy doc inicjalizowany z dysku.

## 5. Lokalne uruchamianie kodu

Trzy tiery, wybierane wg języka i platformy:

1. **In-browser sandbox** (zawsze działa): iframe + WebContainer dla JS/TS/HTML; Pyodide dla Pythona
2. **Local helper** (opt-in): mały binarka (Tauri ~3MB) którą user instaluje raz; udostępnia `localhost:port` z `execute` endpointem; auth przez token wpisany w UI
3. **Brak runnera** (Safari mobile etc.): tylko podgląd, bez exec

UI pokazuje wyraźnie który tier jest aktywny i czego userowi brakuje.

## 6. Bezpieczeństwo

- **Origin isolation:** każdy preview w iframe z `sandbox` attribute
- **WebRTC SRTP** — szyfrowanie end-to-end domyślnie
- **Room ID** = długi losowy token (capability URL — kto ma link ten ma dostęp)
- **Permission UX:** przy każdym otwarciu folderu jasny prompt co aplikacja może (read-only vs read-write)
- **Brak telemetrii treści plików** — serwer nie loguje co user pisze

## 7. Fazy implementacji

**Faza 0 — Skeleton (1-2 dni)**
- Vite + React + Tailwind setup
- Monaco zaintegrowany, otwiera placeholder tekst
- PWA manifest, instalowalna

**Faza 1 — Lokalne pliki (3-5 dni)**
- File System Access API wrapper z capability detection
- File tree UI (sidebar z folderami)
- Otwórz folder → edit → zapisz na dysk
- OPFS fallback z import/export

**Faza 2 — Editor experience (3-4 dni)**
- Tabs, split view
- Wyszukiwanie w plikach (ripgrep-like w WASM, np. `web-tree-sitter`)
- Syntax highlighting dla wszystkich popularnych języków (Monaco ma to out-of-the-box)
- Command palette (Ctrl+Shift+P)
- Theme system (dark/light + custom)

**Faza 3 — Collab (5-7 dni)**
- Signaling server (Node + ws, ~100 linii kodu)
- Yjs + y-monaco + y-webrtc
- Awareness (kursory, zaznaczenia, nicki)
- Room creation / join przez URL
- Conflict resolution z dyskiem (kto pisze do pliku gdy wielu edytuje?)

**Faza 4 — Code runner (4-6 dni)**
- WebContainer integration dla Node
- Pyodide dla Python
- Terminal output panel (xterm.js)
- Optional local helper protocol + Tauri binarka

**Faza 5 — Polish (ongoing)**
- Git integration (isomorphic-git, w pełni w browserze)
- Extensions system (proste — eval pluginów z URL)
- Mobile UX (touch, virtual keyboard)
- Offline mode (service worker cache całej aplikacji)

## 8. UI/UX

UI projektujemy przez **ui-pro-max** skill. Brief który mu przekażemy:
- IDE-style layout: lewy sidebar (file tree + collab participants), centrum (editor z tabs), prawy/dolny panel (terminal / preview / problems)
- Dark mode first, ale theming pluggable
- Live cursors z kolorami per-user i nickami floating obok
- Status bar: aktualny język, encoding, line/col, connected peers, runner status
- Command palette jako primary nav (Ctrl+P / Ctrl+Shift+P)
- Inspiracje: VS Code, Zed, Lapce — ale lżejsze, bardziej "web-native"

### Paleta Ceraluminum (warm dark)

Inspiracja: ceraluminium z nowych laptopów Asus — ciepły, beżowo-szampański metalik. Cała aplikacja na ciepłej, niemal-czarnej bazie z champagne/taupe akcentami.

| Token | Hex | Użycie |
|---|---|---|
| `bg-base` | `#1A1612` | najgłębsze tło (canvas) |
| `bg-surface` | `#25201A` | sidebary, terminal, panele |
| `bg-elevated` | `#322B22` | aktywne taby, hover, command palette |
| `bg-highlight` | `#3D352A` | aktywna linia w edytorze, selection |
| `border` | `#4A4135` | wszystkie granice paneli |
| `border-strong` | `#5C5040` | focus ring, active borders |
| `text-primary` | `#F0E8DA` | główny tekst (warm cream) |
| `text-secondary` | `#B5A78D` | drugorzędny (warm taupe) |
| `text-muted` | `#7C7060` | komentarze, hints, placeholders |
| `accent` | `#C9B194` | brand / ceraluminium metal |
| `cta` (run/success) | `#A8B373` | warm sage zamiast jaskrawej zieleni |
| `warning` | `#D9B26F` | unsaved, dirty state |
| `danger` | `#D08770` | błędy, warm coral |
| `info` | `#8FA8B5` | links, branch indicator |

**Live cursor kolory** (per-user, rotowane): `#E69A8D` (coral), `#C9A961` (gold), `#A8B373` (sage), `#B89AC9` (mauve), `#D9B26F` (amber).

**Syntax highlighting** (Monaco custom theme `ceraluminum-dark`):
- keywords: `#C9A961` (gold)
- strings: `#A8B373` (sage)
- functions: `#E0B978` (honey)
- comments: `#7C7060` (muted taupe)
- numbers/literals: `#D08770` (coral)
- types: `#B5A78D` (taupe)

## 9. Do ustalenia przed startem

1. **Hosting:** Vercel / Cloudflare Pages / własny VPS. Signaling server może iść na Cloudflare Workers (Durable Objects) — 0 maintenance.
2. **Scope / monetyzacja:** hobby, open source, czy SaaS. Wpływa na auth i quotas.
3. **Priorytet faz:** zaczynamy fazą 0→1 (samodzielny editor) czy idziemy od razu w stronę collab MVP.
4. **Nazwa projektu** + branding direction dla UI.
