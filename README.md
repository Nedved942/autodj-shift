<p align="center">
  <img src="assets/brand/Logo/AutoDJ-Shift-Midnight.png" width="760" alt="AutoDJ Shift — Automatic music rotation for dance events.">
</p>

# AutoDJ Shift

AutoDJ Shift automatycznie zmienia dwa style muzyczne na jednej sali. Piosenki wybrzmiewają do końca, a długie sety wracają w miejscu pauzy.

**0.1.0 · wydanie testowe** dla Windows x64. Obsługuje dwie lokalne kolejki lub jedną kolejkę lokalną i Spotify Desktop w wersji beta. Interfejs i ustawienia są lokalne. Aplikacja nie wymaga konta AutoDJ Shift.

[Plan rozwoju](ROADMAP.md) · [Identyfikacja wizualna](BRAND.md) · [Praca z kodem](AGENTS.md)

## Pobieranie i instalacja

1. Otwórz [kompilacje Windows](https://github.com/Nedved942/autodj-shift/actions/workflows/windows.yml) i wybierz ostatnie udane zadanie z gałęzi `main`. Do pobierania z GitHub Actions zaloguj się na GitHubie.
2. W sekcji **Artifacts** pobierz **AutoDJ-Shift-Windows-x64**. Rozpakuj ZIP i uruchom plik kończący się na `-setup.exe`.
3. Otwórz AutoDJ Shift z menu Start. Program korzysta z WebView2. Jeśli go brakuje, instalator może potrzebować internetu. Instalator testowy jest niepodpisany.

Możesz również pobrać **AutoDJ-Shift-HTML** i otworzyć rozpakowany plik HTML w Edge lub Chrome. W tej wersji działają lokalne pliki audio. Po odświeżeniu trzeba wskazać je ponownie. Nie zamykaj karty podczas imprezy.

## Pierwsza impreza

1. Podaj nazwy dwóch stylów. W każdej karcie wybierz pliki. Możesz zaznaczyć wiele utworów naraz. Kolejka odtwarza się w pętli. Kliknij nazwę pliku, żeby zobaczyć listę lub wymienić muzykę.
2. Wybierz **Dokończ utwór** dla piosenek albo **Set · pauza i wznów** dla długiego nagrania. Jeśli set skończy się przed zmianą stylu, program przejdzie do kolejnego pliku z tej kolejki lub powtórzy jedyny plik.
3. Wybierz tryb w sekcji **Harmonogram** i kliknij **Uruchom automat**. Ustawienia są zapisywane przy starcie i po zatwierdzeniu zmian. Nie przenoś wybranych plików w trakcie imprezy.

| Tryb | Działanie |
| --- | --- |
| Bloki czasowe | Start od razu. Każdy styl dostaje pełny zadany czas, np. 10 i 20 minut. Ręczna pauza zatrzymuje odliczanie. |
| Hybrydowy | Podajesz godzinę startu i długości bloków. Kolejne zmiany trzymają się zegara. |
| Konkretne godziny | Podajesz kolejno godziny dla naprzemiennych stylów. Plan może przejść przez północ. Po ostatniej zmianie muzyka gra do zatrzymania. |

W trybach godzinowych pierwsza godzina oznacza jej najbliższe wystąpienie. Jeśli właśnie trwa wskazana minuta, automat ruszy od razu. Przed startem sprawdź komunikat „dzisiaj” albo „jutro”. Pauza nie przesuwa zaplanowanych godzin. Po wyjątkowo długim utworze program pomija bloki, które już minęły.

**Przykład** · Plan hybrydowy od 22:00, po 20 minut na styl. Bachata kończy się o 22:22. Set zouka gra do 22:40, czyli przez 18 minut. Przy następnym powrocie wznowi się od 18:00 nagrania.

## Sterowanie podczas imprezy

- **Live** pokazuje bieżący styl, licznik i następny blok. **Oś czasu** rozwija podgląd planu. **Studio** pokazuje oba odtwarzacze w tej samej sesji.
- **Następny utwór** przechodzi do następnej pozycji. Jeśli minął już czas bloku lokalnego, zakończenie utworu uruchamia zmianę stylu.
- **Edytuj plan** otwiera formularz nad działającą sesją. Przycisk **Wprowadź zmiany** stosuje poprawki od kolejnego bloku. **Anuluj** odrzuca szkic. Tryb, rodzaj źródła i godziny zegarowe zmienisz po zatrzymaniu automatu.
- **Wyciszaj sety przy zmianie** włącza sekundowe wyciszenie przed pauzą i powrót głośności dla lokalnego seta.

## Spotify Desktop · beta

1. W Windows otwórz Spotify Desktop. Uruchom playlistę na tym samym komputerze i wstrzymaj ją. Na czas próby wyłącz przenikanie utworów i powtarzanie jednego utworu.
2. W jednej z kart wybierz **Spotify Desktop · beta** i kliknij **Sprawdź Spotify**. Dla drugiego stylu wybierz lokalną muzykę.
3. Sprawdź pełną rotację przed imprezą. Zakończ sesję przyciskiem **Zatrzymaj** przed zamknięciem okna.

Program odczytuje sesję multimedialną Windows. Po upływie bloku wykrywa zmianę tytułu i artysty, wstrzymuje Spotify i próbuje cofnąć nowy utwór do początku. Krótki fragment kolejnego utworu może być słyszalny. Identyczne metadane kolejnych utworów, brak sesji lub opóźnienie raportowania mogą utrudnić zmianę. Jeśli Spotify nie potwierdzi pauzy, program zgłosi problem i nie rozpocznie równoległego odtwarzania.

## Zakres prób

Testy logiki obejmują opóźnienia, północ, pauzę, edycję i błędy źródeł. Test przeglądarkowy odtwarza wygenerowane pliki WAV i sprawdza wznowienie seta. Test Spotify używa symulowanych odpowiedzi. Pozostają próby z rzeczywistym kontem Spotify, na Windows 10 i 11 oraz dłuższy odsłuch na sali.

[Prototyp projektowy](prototypes/AutoDJ-Shift-Live.html) nadal pozwala przetestować listę zapisanych linków bez dźwięku. W wydaniu 0.1.0 nie ma jeszcze odtwarzania z SoundCloud ani Mixcloud, regulacji BPM czy automatycznego aktualizatora.

## Praca lokalna

Do interfejsu użyj Node.js 24 i npm. Do wersji Windows potrzebne są również [narzędzia Tauri dla Windows](https://v2.tauri.app/start/prerequisites/), w tym Rust z MSVC, narzędzia C++ i WebView2.

```sh
git clone https://github.com/Nedved942/autodj-shift.git
cd autodj-shift
npm ci
npm test
npm run dev
```

Zatrzymaj serwer przed uruchomieniem trybu desktopowego, który sam uruchamia Vite.

| Polecenie | Wynik |
| --- | --- |
| `npm run tauri dev` | Okno aplikacji w trybie deweloperskim |
| `npm run tauri build -- --bundles nsis` | Instalator w `src-tauri/target/release/bundle/nsis/` |
| `npm run build` | Sprawdzenie typów i pliki interfejsu w `dist/` |
| `npm run portable` | Samodzielna wersja przeglądarkowa w `portable/index.html` |
| `npm run test:audio` | Test WAV w Edge lub w Chromium wskazanym przez zmienną `CHROMIUM_PATH` |
| `node prototypes/live.test.cjs` | Test makiety projektowej |

Do aktualizacji czystej kopii na gałęzi `main` użyj `git pull --ff-only` oraz `npm ci`. Instalatory testowe tworzy [GitHub Actions](.github/workflows/windows.yml). Decyzja o licencji projektu pozostaje otwarta.
