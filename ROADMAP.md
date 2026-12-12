# Plan rozwoju AutoDJ Shift

**Najbliższy krok** · Sprawdzić z nową osobą, czy potrafi skonfigurować imprezę w ciągu minuty. Numery wersji wyznaczają proponowaną kolejność prac. Zaznaczamy etap jako zakończony po sprawdzeniu jego wyniku.

## Przygotowanie

- [x] Uzgodnić nazwę, znak Shift Waves, paletę i typografię. Zobacz [standard marki](BRAND.md).
- [x] Ustalić architekturę hybrydową, pierwszą platformę i zasady rotacji.
- [x] Umieścić dokumentację i materiały marki w repozytorium.
- [x] Wybrać Minimal do konfiguracji i Live podczas imprezy. Edycja korzysta z formularza Minimal w ramach trwającej sesji.
- [x] Udostępnić [prototyp HTML](prototypes/AutoDJ-Shift-Live.html) z rozwijaną osią czasu w Live.
- [ ] Przeprowadzić próbę pierwszego uruchomienia z nową osobą.
- [ ] Na Windows sprawdzić sterowanie Spotify Desktop, SoundCloud i Mixcloud. Dla każdego źródła zanotować dostępność pauzy, wznowienia, odczytu pozycji, wykrywania końca, zmiany utworu i regulacji głośności. Sprawdzić również dwa style korzystające z tego samego źródła.
- [ ] Zdecydować o licencji projektu i zakresie wykorzystania materiałów marki.

## Do pierwszego stabilnego wydania

| Wersja | Zakres | Jak sprawdzimy efekt |
| --- | --- | --- |
| 0.1.0 | Tauri, React, TypeScript, główne okno, lokalne pliki i budowanie w GitHub Actions | Na Windows można odtworzyć plik dla każdego z dwóch stylów. Po ponownym uruchomieniu program pamięta ustawienia. |
| 0.2.0 | Bloki czasowe i automatyczna rotacja | Układy 10/20 i 15/15 działają przez kilka cykli. Po upływie czasu kończy się aktualna piosenka, a następna z tej samej kolejki nie startuje. |
| 0.3.0 | Spotify Desktop | Program rozpoznaje właściwy odtwarzacz i przełącza go z plikami lokalnymi. Zamknięcie odtwarzacza daje czytelny komunikat. |
| 0.4.0 | Lokalna lista nazwanych linków do setów i integracje z SoundCloud i Mixcloud | Po ponownym otwarciu programu można wybrać zapisany link dla każdego stylu. Dla obu usług sprawdzamy pauzę na granicy bloku i powrót do zapamiętanej pozycji. Obsługujemy niedostępny link oraz utratę połączenia. |
| 0.5.0 | Konkretne godziny i tryb hybrydowy | Rozwijana oś czasu w Live pokazuje bieżący blok, najbliższe zmiany i przejście przez północ. Późniejsze zakończenie utworu nie przesuwa całej siatki godzin. |
| 0.6.0 | Sterowanie w trakcie imprezy | Działają „Następny utwór” i „Wprowadź zmiany”. Edycję można porzucić bez wpływu na granie. |
| 0.7.0 | Opcjonalne przejścia | Przy obsługiwanych źródłach set wycisza się przed pauzą i wraca do poprzedniego poziomu po wznowieniu. Sprawdzamy też odtwarzanie bez efektu. |
| 0.8.0 | Instalator Windows i aktualizacje z GitHub Releases | Instalacja na czystym systemie działa bez narzędzi programistycznych. Aktualizacja zachowuje ustawienia i nie przerywa imprezy. |
| 0.9.0 | Próby podczas imprez | Sprawdzamy wielogodzinną rotację, zachowanie po awarii źródła oraz wygodę obsługi na sali. |
| 1.0.0 | Pierwsze stabilne wydanie | Potwierdzamy działanie na Windows 10 i 11, publikujemy instalator, instrukcję i listę obsługiwanych połączeń źródeł. |

## Próba pierwszego uruchomienia

Osoba, która wcześniej nie widziała programu, dostaje gotową playlistę i link do setu. Ma ustawić start o 22:00, po 20 minut na styl, wskazać godzinę drugiej zmiany i uruchomić automat. Mierzymy czas od otwarcia głównego okna do zatwierdzenia planu. Cel to **maksymalnie 60 sekund bez podpowiedzi**.

## Dalsze kierunki

- Wyszukiwanie setów po tytule lub nazwie DJ-a w SoundCloud i Mixcloud z opcją zapisania wyniku. Najpierw sprawdzić dostęp do wyszukiwania w każdej usłudze.
- Opcjonalny widok Studio z podglądem obu źródeł. Przejście z Live i z powrotem zachowuje odtwarzanie oraz pozycję w secie.

- Tempo dla każdego stylu i docelowe BPM. Najpierw ocenić jakość zmiany tempa bez zmiany wysokości dźwięku dla plików lokalnych.
- Dodatkowe przejścia, w tym krótkie nakładanie dźwięku tam, gdzie można sterować dwoma niezależnymi strumieniami.
- Strona projektu na Cloudflare Pages z odnośnikiem do instalatora i historią wydań.
- Wersja przeglądarkowa ze wspólnym interfejsem i harmonogramem. Zakres źródeł ustalić po testach w przeglądarkach.

[Powrót do opisu projektu](README.md)
