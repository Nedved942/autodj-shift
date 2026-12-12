<p align="center">
  <img src="assets/brand/Logo/AutoDJ-Shift-Midnight.png" width="760" alt="AutoDJ Shift — Automatic music rotation for dance events.">
</p>

# AutoDJ Shift

AutoDJ Shift automatycznie zmienia dwa style muzyczne na jednej sali. Piosenki wybrzmiewają do końca, a długie sety wracają w miejscu pauzy.

**0.2.0 · wydanie testowe** dla Windows x64 i przeglądarki. Dla obu stylów można wybrać pliki lokalne lub set z linku (SoundCloud i Mixcloud w wersji beta). Na Windows jeden styl może korzystać ze Spotify Desktop w wersji beta. Ustawienia są lokalne. Aplikacja nie wymaga konta AutoDJ Shift.

[Plan rozwoju](ROADMAP.md) · [Identyfikacja wizualna](BRAND.md) · [Praca z kodem](AGENTS.md)

## Pobieranie i instalacja

1. Otwórz [kompilacje Windows](https://github.com/Nedved942/autodj-shift/actions/workflows/windows.yml) i wybierz ostatnie udane zadanie z gałęzi `main`. Do pobierania z GitHub Actions zaloguj się na GitHubie.
2. W sekcji **Artifacts** pobierz **AutoDJ-Shift-Windows-x64**. Rozpakuj ZIP i uruchom plik kończący się na `-setup.exe`.
3. Otwórz AutoDJ Shift z menu Start. Program korzysta z WebView2. Jeśli go brakuje, instalator może potrzebować internetu. Instalator testowy jest niepodpisany.

Możesz również pobrać **AutoDJ-Shift-HTML** i otworzyć rozpakowany plik HTML w Edge lub Chrome. W tej wersji działają lokalne pliki audio i opcja „Set z linku”. Po odświeżeniu trzeba ponownie wybrać pliki z dysku. Zachowaj plik HTML w tym samym miejscu, bo po zmianie adresu przeglądarka może nie widzieć poprzednich ustawień. Nie zamykaj karty podczas imprezy.

## Pierwsza impreza

1. Podaj nazwy dwóch stylów. W każdej karcie wybierz pliki. Możesz zaznaczyć wiele utworów naraz. Kolejka odtwarza się w pętli. Kliknij nazwę pliku, żeby zobaczyć listę lub wymienić muzykę.
2. Wybierz **Dokończ utwór** dla piosenek albo **Set · pauza i wznów** dla długiego nagrania. Jeśli set skończy się przed zmianą stylu, program przejdzie do kolejnego pliku z tej kolejki lub powtórzy jedyny plik.
3. Wybierz tryb w sekcji **Harmonogram** i kliknij **Uruchom automat**. Ustawienia są zapisywane przy starcie i po zatwierdzeniu zmian. Nie przenoś wybranych plików w trakcie imprezy.

| Tryb | Działanie |
| --- | --- |
| Bloki czasowe | Start od razu. Każdy styl dostaje pełny zadany czas, np. 10 i 20 minut. Ręczna pauza zatrzymuje odliczanie. |
| Hybrydowy | Wybierz „Start o godzinie” albo „Graj od razu”. W drugim wariancie wpisz godzinę pierwszej zmiany. Długości kolejnych bloków wyznaczają stałe godziny przełączeń. |
| Konkretne godziny | Podajesz kolejno godziny dla naprzemiennych stylów. Plan może przejść przez północ. Po ostatniej zmianie muzyka gra do zatrzymania. |

W trybach godzinowych pierwsza godzina oznacza jej najbliższe wystąpienie. Jeśli właśnie trwa wskazana minuta, automat ruszy od razu. Przed startem sprawdź komunikat „dzisiaj” albo „jutro”. Pauza nie przesuwa zaplanowanych godzin. Po wyjątkowo długim utworze program pomija bloki, które już minęły.

**Przykład** · Jest 21:53. W trybie hybrydowym wybierasz „Graj od razu”, pierwszą zmianę o 22:00 i bloki po 20 minut. Bachata rusza po kliknięciu „Uruchom automat”. Piosenka kończy się o 22:02. Set zouka gra przez 18 minut do 22:20. Bachata wraca do 22:40 lub do końca ostatniej piosenki. Przy kolejnym powrocie set wznowi się od 18:00 nagrania.

## Sterowanie podczas imprezy

- **Live** pokazuje bieżący styl, licznik i następny blok. **Oś czasu** rozwija podgląd planu. **Studio** pokazuje oba odtwarzacze w tej samej sesji.
- **Zmień godzinę** pozwala wpisać godzinę najbliższej zmiany lub skorygować ją o 5 minut. Po kliknięciu **Wprowadź zmiany** licznik i oś reagują od razu. W trybie hybrydowym od nowej godziny liczą się kolejne zmiany. W trybie „Konkretne godziny” późniejsze punkty zostają na swoich miejscach.
- **Po tym utworze** pozwala przejść do drugiego stylu po końcu aktualnej piosenki. Dla seta **Zmień teraz** zatrzymuje go i przełącza styl. Podanie trwającej minuty daje ten sam efekt. Godzina, która już minęła, oznacza jutro. Sprawdź podpowiedź przed zatwierdzeniem.
- **Następny utwór** przechodzi do następnej pozycji. Jeśli minął już czas bloku lokalnego, zakończenie utworu uruchamia zmianę stylu.
- **Edytuj plan** otwiera formularz bez zatrzymywania muzyki. Zmiana liczby minut aktywnego stylu przelicza trwający blok od jego początku (w hybrydzie od godziny planowanej). Wpisanie godziny najbliższej zmiany zastępuje to wyliczenie. Po zatwierdzeniu czas aktualizuje się od razu, a nowa kolejka, nazwa i pozostałe ustawienia obowiązują od przełączenia. **Anuluj** odrzuca szkic. Tryb i rodzaj źródła zmienisz po zatrzymaniu automatu.
- **Wyciszaj sety przy zmianie** włącza sekundowe wyciszenie przed pauzą i powrót głośności dla lokalnego seta. Dla SoundCloud wysyłamy również polecenia głośności. Dla Mixcloud używamy pauzy bez wyciszenia.

## SoundCloud i Mixcloud · beta

1. Wybierz **Set z linku**, wklej pełny adres pojedynczego nagrania i opcjonalnie wpisz krótką nazwę. **Zapisz link** dodaje go do wspólnej listy. Zapis działa też dla innych adresów HTTP i HTTPS, które nie obsługują odtwarzania w aplikacji.
2. Kliknij **Użyj seta**, a następnie **Uruchom automat**. Wczytanie odtwarzacza wymaga internetu. Jeśli serwis czeka na kliknięcie, użyj przycisku odtwarzania bezpośrednio w jego panelu pod widokiem Live. Do pauzy podczas imprezy używaj przycisków AutoDJ Shift.
3. Sprawdź pełną rotację przed imprezą. Każdy styl zachowuje własny odtwarzacz i miejsce pauzy w bieżącej sesji. Przy braku potwierdzenia pauzy program zamyka odtwarzacz i zgłasza błąd. W razie problemu możesz ponowić próbę lub pominąć niedostępny set. Zamknięcie odtwarzacza może oznaczać utratę pozycji.
4. Adresy pozostają w lokalnych ustawieniach i na liście zapisanych setów, dopóki ich nie zmienisz. Usunięcie z listy nie zmienia planu. Sam zapis nie wysyła adresu do serwisu. Po rozpoczęciu danego bloku aplikacja łączy się z osadzonym odtwarzaczem usługodawcy.

Obsługa dotyczy pojedynczych setów dostępnych do osadzenia. Skrócone linki, prywatne nagrania, ograniczenia konta lub przeglądarki i brak sieci mogą uniemożliwić odtwarzanie. Nie ma jeszcze wyszukiwania w katalogach. Dokumentacja odtwarzaczy [SoundCloud](https://developers.soundcloud.com/docs/api/html5-widget) i [Mixcloud](https://www.mixcloud.com/developers/widget/).

## Spotify Desktop · beta

1. W Windows otwórz Spotify Desktop. Uruchom playlistę na tym samym komputerze i wstrzymaj ją. Na czas próby wyłącz przenikanie utworów i powtarzanie jednego utworu.
2. W jednej z kart wybierz **Spotify Desktop · beta** i kliknij **Sprawdź Spotify**. Dla drugiego stylu wybierz lokalną muzykę lub set z linku.
3. Sprawdź pełną rotację przed imprezą. Zakończ sesję przyciskiem **Zatrzymaj** przed zamknięciem okna.

Program odczytuje sesję multimedialną Windows. Po upływie bloku wykrywa zmianę tytułu i artysty, wstrzymuje Spotify i próbuje cofnąć nowy utwór do początku. Krótki fragment kolejnego utworu może być słyszalny. Identyczne metadane kolejnych utworów, brak sesji lub opóźnienie raportowania mogą utrudnić zmianę. Jeśli Spotify nie potwierdzi pauzy, program zgłosi problem i nie rozpocznie równoległego odtwarzania.

## Zakres prób

Testy logiki obejmują opóźnienia, północ, pauzę, edycję i błędy źródeł. Test przeglądarkowy odtwarza wygenerowane pliki WAV i sprawdza wznowienie seta. Testy automatyczne integracji zewnętrznych używają symulowanych odpowiedzi. Pozostają próby pełnej rotacji z rzeczywistym kontem Spotify i obiema usługami internetowymi, na Windows 10 i 11 oraz dłuższy odsłuch na sali.

[Prototyp projektowy](prototypes/AutoDJ-Shift-Live.html) pozostaje wcześniejszą makietą bez dźwięku. W 0.2.0 nie ma jeszcze regulacji BPM ani automatycznego aktualizatora.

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
| `npm run test:audio` | Test WAV, edycji Live i symulowanych odtwarzaczy w Edge lub Chromium wskazanym przez `CHROMIUM_PATH` |
| `node prototypes/live.test.cjs` | Test makiety projektowej |

Do aktualizacji czystej kopii na gałęzi `main` użyj `git pull --ff-only` oraz `npm ci`. Instalatory testowe tworzy [GitHub Actions](.github/workflows/windows.yml). Decyzja o licencji projektu pozostaje otwarta.
