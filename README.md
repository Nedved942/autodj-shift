<p align="center">
  <img src="assets/brand/Logo/AutoDJ-Shift-Midnight.png" width="760" alt="AutoDJ Shift — Automatic music rotation for dance events.">
</p>

# AutoDJ Shift

AutoDJ Shift ma automatycznie zmieniać style muzyczne na jednej sali tanecznej. Organizator wybiera dwa źródła, układa plan wieczoru i włącza automat. Piosenki wybrzmiewają do końca, a długie sety wracają w miejscu pauzy.

**Stan projektu** · W repozytorium są interaktywny prototyp, dokumentacja i materiały marki. Pierwsze wydanie na Windows jest w przygotowaniu. Kod aplikacji i instalator nie są jeszcze dostępne.

[Plan rozwoju](ROADMAP.md) · [Identyfikacja wizualna](BRAND.md) · [Wskazówki dla osób rozwijających projekt](AGENTS.md)

## Wypróbuj prototyp

[Pobierz prototyp HTML](https://github.com/Nedved942/autodj-shift/raw/refs/heads/main/prototypes/AutoDJ-Shift-Live.html) lub otwórz [plik w repozytorium](prototypes/AutoDJ-Shift-Live.html) i wybierz **Download raw file**. Otwórz pobrany plik w przeglądarce. Symulacja działa lokalnie, bez dźwięku i połączeń z odtwarzaczami.

1. Kliknij **Uruchom automat**, aby przejść z konfiguracji do Live.
2. Przycisk **Oś czasu** pokazuje bieżący blok i do pięciu kolejnych zmian. Kliknij go ponownie, żeby zwinąć podgląd.
3. Przy domyślnych ustawieniach wybierz **Do zmiany**, a następnie **Do końca utworu**. Zobaczysz, jak opóźniona zmiana wpływa na plan.

## Przykład imprezy

Od 22:00 na zmianę grają bachata z playlisty i zouk brazylijski z długiego setu. Organizator wybiera po 20 minut na styl. W trybie hybrydowym program wylicza godziny na cały wieczór.

| Planowana godzina | Styl | Co wydarzy się na sali |
| --- | --- | --- |
| 22:00 | Bachata | Rozpoczyna się odtwarzanie playlisty. |
| 22:20 | Zouk | Ostatnia bachata trwa do 22:22. Set rusza po jej zakończeniu. |
| 22:40 | Bachata | Program pauzuje set po 18 minutach i wraca do playlisty. |
| 23:00 | Zouk | Po dokończeniu bieżącej piosenki set wznawia się od 18:00 nagrania. |

W tym przykładzie opóźnienie skraca kolejny blok. Godziny następnych zmian pozostają zgodne z planem. W trybie **Bloki czasowe** każdy styl dostaje pełny czas liczony od faktycznego rozpoczęcia.

## Konfiguracja w minutę

Tak ma wyglądać pierwsze uruchomienie przy przygotowanych źródłach muzyki.

1. Nazwij oba style i dla każdego wybierz pliki lokalne, Spotify Desktop albo link do nagrania. Link możesz wkleić bezpośrednio lub wybrać z zapisanych setów.
2. Wybierz sposób zmiany stylów. Ustaw długości bloków, wpisz konkretne godziny albo podaj godzinę startu i długości bloków w trybie hybrydowym.
3. Sprawdź podgląd najbliższych zmian i kliknij **Uruchom automat**.

Po uruchomieniu automatu ekran konfiguracji **Minimal** ustąpi miejsca widokowi **Live**. Zobaczysz w nim aktualny styl, odtwarzany materiał i najbliższą zmianę. Przycisk **Edytuj plan** otworzy ten sam formularz co przed startem. Muzyka będzie grała dalej według aktywnego planu. Wybierz **Wprowadź zmiany**, aby zatwierdzić poprawki, albo **Anuluj**, by je odrzucić.

## Zapisane sety

Dla obu stylów planujemy pole **Link do nagrania**. Wklej adres, nadaj mu nazwę i wybierz **Zapisz w setach**. Przy kolejnej imprezie wybierz pozycję z lokalnej listy. Zapis dotyczy nazwy i linku. Możliwość sterowania nagraniem zależy od integracji ze źródłem. W pierwszej kolejności sprawdzimy SoundCloud i Mixcloud.

## Platforma i instalacja

Pierwszym celem jest instalator dla Windows 10 i 11. Interfejs będzie po polsku, a ustawienia pozostaną na komputerze. AutoDJ Shift nie wymaga własnego konta. Dostęp do zewnętrznych źródeł może wymagać zalogowania w wybranym serwisie.

Po publikacji pierwszej wersji instalator i instrukcja pojawią się w [wydaniach GitHub](https://github.com/Nedved942/autodj-shift/releases). Wersja przeglądarkowa jest planowana na później.

## Praca lokalna

Do pobrania obecnej dokumentacji i materiałów wystarczy Git.

```sh
git clone https://github.com/Nedved942/autodj-shift.git
cd autodj-shift
```

Aby pobrać kolejne zmiany, w katalogu projektu na gałęzi `main` wykonaj `git pull --ff-only`. Instrukcja uruchomienia aplikacji pojawi się wraz z pierwszym działającym kodem.

Testy logiki prototypu można uruchomić z katalogu projektu poleceniem `node prototypes/live.test.cjs`. Używają wbudowanych modułów Node.js i symulują interfejs bez przeglądarki.

## Licencja

Wybór licencji pozostaje otwarty.
