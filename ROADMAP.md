# AutoDJ Shift · Plan rozwoju

**Cel** · Osoba, która pierwszy raz widzi aplikację, ma skonfigurować imprezę na jednej sali w ciągu minuty. Do wersji 1.0 skupiamy się na dwóch stylach, niezawodności rotacji i prostocie interfejsu.

## Do pierwszego stabilnego wydania

| Wersja | Zakres | Stan |
| --- | --- | --- |
| 0.1.0 | Interfejs, pliki lokalne i instalator Windows | Wydano |
| 0.2.0 | Rotacja, trzy harmonogramy, Live i Studio, pierwsze integracje | Wydano |
| 0.3.0 | Foldery, kolejki, losowanie, pierwszy styl, długość wyciszenia | Wydano |
| 0.4.0 | Tempo, profile imprez i ustawienia | Wydano |
| 0.5.0 | Kontrola źródeł, odzyskiwanie sesji, przenoszenie profili, historia błędów, ochrona przed uśpieniem, nowy panel BPM i instrukcja. | Wydano |
| 0.6.0 | Spotify Desktop, SoundCloud i Mixcloud w wersji beta. Zapamiętywanie pozycji, obsługa słabej sieci i biblioteka setów. | Wydano |
| 0.7.0 | Pomiar BPM w kilku fragmentach, regulacja tempa i podgląd fali w Studio, wyrównanie głośności oraz przejścia między lokalnymi piosenkami. | Wydano |
| 0.8.0 | Aktualizacje Windows poza imprezą, kanały testowy i stabilny, sprawdzanie SHA-256, strona pobierania i przygotowanie publikacji oraz podpisywania. | Testy dystrybucji |
| 0.8.1 | Ekran dla sali, tempo pojedynczego utworu, cofanie, bezpieczniejszy wybór godziny i praca w tle w Windows. | Testy na sali |
| **0.8.2** | **Ekran dla sali w stylu Live. Kołowy licznik, fala i układ dopasowany do rozmiaru okna.** | **Wersja testowa** |
| 0.9.0 | Próby podczas imprez. Stabilność, zużycie zasobów, różne ekrany, skróty, pełny ekran, ochrona przed przypadkowym zatrzymaniem i wybór licencji. | Następny etap |
| 1.0.0 | Stabilna wersja na Windows 10 i 11, instrukcja i potwierdzona lista obsługiwanych źródeł. | Cel |

**Próba na sali 0.8.2** · Przenieś widżet na dodatkowy ekran. Zminimalizuj okno organizatora, sprawdź zmianę stylu i licznik przy opóźnionym końcu utworu. Sprawdź cofanie w Spotify Desktop i korektę rytmu na kilku własnych nagraniach.

**Próba dystrybucji 0.8.0** · Po udostępnieniu nowszego wydania sprawdź jego wykrywanie, pobranie, uruchomienie instalatora i zachowanie profili. Przed 1.0 potwierdź podpis Windows i dostępność strony pod stałym adresem.

**Próba dźwięku 0.7.0** · Sprawdź kilka utworów zouka i bachaty o znanym BPM. Porównaj ich głośność przy włączonej i wyłączonej korekcie. Zmień cel w Studio w połowie piosenki. Sprawdź pozycję, godzinę zmiany i zakończenie utworu przy włączonych przejściach.

**Do sprawdzenia w integracjach beta** · Na Windows wykonaj dwie pełne rotacje Spotify z każdym z serwisów. Sprawdź koniec utworu, powrót do seta po zamknięciu programu, krótką utratę sieci i ponowne otwarcie Spotify. Przy odmowie przewijania pozycja powinna pozostać zapisana do świadomego wyboru „Od początku”.

## Warunki wydania 1.0

- Pierwsza konfiguracja bez podpowiedzi w maksymalnie 60 sekund.
- Co najmniej 8 godzin ciągłej rotacji w teście oraz udane próby podczas rzeczywistych imprez.
- Wszystkie trzy harmonogramy, dokończenie piosenek i powrót do pozycji seta działają także po północy.
- Sprawdzone integracje, zachowanie po awarii i odzyskiwanie sesji.
- Instalacja i aktualizacja bez narzędzi programistycznych. Dostępna strona projektu i dokumentacja.

## Po wydaniu stabilnym

Kolejność priorytetów pozostaje niezależna od numerów przyszłych wydań.

1. Statystyki imprezy i historia odtwarzania.
2. Dalszy rozwój ekranu dla uczestników po próbach na sali.
3. Kolejne języki interfejsu, najpierw angielski.
4. Obsługa więcej niż dwóch stylów muzycznych.
5. Sterowanie z telefonu lub aplikacja mobilna.

## Zasady

Windows ma pierwszeństwo. Podstawowe funkcje działają lokalnie, bez konta AutoDJ Shift i bez internetu przy muzyce z dysku. Interfejs domyślnie pozostaje po polsku. Dodatkowe funkcje pokazujemy na żądanie. Przed rozszerzeniem zakresu sprawdzamy, czy zmiana ułatwi organizację imprezy i zachowa ciągłość muzyki.

[Instrukcja i stan integracji](README.md) · [Standard marki](BRAND.md)
