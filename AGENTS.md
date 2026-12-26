# Praca nad AutoDJ Shift

Przeczytaj [opis projektu](README.md), [plan rozwoju](ROADMAP.md) oraz [standard marki](BRAND.md). Sprawdź bieżący stan plików i zmian użytkownika. Dokumenty opisują też planowane funkcje. Zawsze potwierdź w kodzie i testach, co już działa.

## Cel i interfejs

- Organizator ma skonfigurować imprezę na jednej sali w minutę. Dwa style, dwa wybory źródła, plan, podgląd i start powinny mieścić się w głównym oknie. Dodatkowe opcje pokazuj na żądanie.
- Interfejs i dokumentację użytkową pisz po polsku. Zachowaj nazwę AutoDJ Shift i angielskie hasło marki.
- Ustawienia przechowuj lokalnie. Bez kont AutoDJ Shift, własnego serwera i obowiązkowego połączenia z internetem przy pracy z lokalnymi plikami.
- Przed startem użyj widoku Minimal (A). Po uruchomieniu automatu pokaż Live (C). „Edytuj plan” otwiera formularz Minimal nad bieżącą sesją. Jeśli jest dostępny widok Studio (B), współdzieli z Live jeden zegar, plan, pozycje i stan odtwarzania.
- Zapisuj aktualne prototypy w katalogu `prototypes/`. W odpowiedzi udostępnij także plik do pobrania. W widoku Live zachowaj domyślnie zwiniętą oś czasu bez wpływu na odtwarzanie.
- Podczas odtwarzania oddziel edytowany formularz od aktywnego planu. „Wprowadź zmiany” ma sprawdzić cały formularz przed zastosowaniem. Przy błędzie zachowaj działający plan. „Anuluj” odrzuca szkic. Samo wpisywanie nie może sterować dźwiękiem.

## Architektura docelowa

- Pierwsze wydanie na Windows 10 i 11. Użyj Tauri z interfejsem React i TypeScript. Natywne integracje Windows umieść po stronie Tauri. Zachowaj niezależność widoków i reguł harmonogramu od API Windows, aby można je było wykorzystać w przeglądarce.
- Oddziel wyliczanie planu od wykonania komend odtwarzacza. Harmonogram powinien przyjmować czas i zdarzenia jako dane wejściowe. W testach symuluj upływ minut bez czekania w czasie rzeczywistym.
- Dla obu stylów udostępnij ten sam wybór źródeł. Uwzględnij pliki lokalne, Spotify Desktop oraz link do SoundCloud lub Mixcloud. Traktuj sposób odtwarzania (piosenki lub set) oddzielnie od rodzaju źródła.
- Pozwól zapisać lokalnie nazwę i dowolny poprawny adres HTTP lub HTTPS do seta dla obu stylów. Zachowuj parametry adresu i rozpoznawaj serwis po nazwie hosta. Zapis odnośnika jest niezależny od obsługi odtwarzania oraz zatwierdzenia zmian planu. Nie pobieraj nagrania przy zapisie i nie umieszczaj prywatnych adresów w repozytorium ani logach.
- Każde źródło powinno zgłaszać obsługiwane operacje. Sprawdź wykrywanie końca, pauzę, wznowienie, pozycję, głośność i następny utwór. Zweryfikuj, czy dwa style mogą współdzielić usługę bez utraty pozycji. Wyjaśniaj użytkownikowi konkretne ograniczenia wykryte w testach.
- Zewnętrzny odtwarzacz może zareagować z opóźnieniem. Powiąż zdarzenie z aktywnym źródłem i bieżącym utworem. Ponowne zgłoszenie końca nie może wywołać drugiego przełączenia.

## Reguły rotacji

| Tryb | Następna zmiana |
| --- | --- |
| Bloki czasowe | Od faktycznego startu stylu odlicz jego pełny czas. |
| Konkretne godziny | Korzystaj z ręcznie podanych godzin i przypisanych stylów. |
| Hybrydowy | Wylicz kolejne godziny z godziny startu i powtarzanych długości bloków. Zachowaj ustalony plan mimo opóźnienia pojedynczej zmiany. |

1. Dla piosenek po osiągnięciu granicy poczekaj na koniec aktualnego utworu. Nie rozpoczynaj następnego utworu z tego bloku. Gdy oba zdarzenia wystąpią jednocześnie, przełącz tylko raz.
2. Dla setu na granicy bloku wykonaj pauzę. Zachowaj pozycję osobno dla każdego stylu i źródła. Przy powrocie wznów odtwarzanie bez ręcznych znaczników. Nie czekaj na koniec setu.
3. Przy włączonym przejściu rozpocznij wyciszanie odpowiednio przed granicą. Po wznowieniu wróć łagodnie do poprzedniego poziomu. Steruj tylko wybranym źródłem, bez zmieniania globalnej głośności Windows.
4. Rozróżniaj polecenie „Następny utwór” od zmiany stylu. W widoku grania pokazuj planowaną godzinę i stan „Czekam na koniec utworu”, gdy trwa opóźnienie.

W wydaniu testowym przyjęto następujące zachowanie. Po przekroczeniu kilku godzin przełączenia pomijamy nieaktualne bloki. Po końcu pliku przechodzimy do kolejnego w zapętlonej kolejce. Po zatwierdzeniu godzina najbliższej zmiany oraz minuty aktywnego stylu od razu zmieniają bieżący licznik. Piosenka nadal wybrzmiewa do końca. Zmiany długości wyciszania oraz tempa plików lokalnych obowiązują od razu po zatwierdzeniu. Dostosuj licznik pozostałego czasu do prędkości odtwarzania. Zmiana tempa zachowuje pozycję i wysokość dźwięku. Gdy brakuje BPM, zachowaj oryginalną prędkość. Po przeliczeniu rytmu z uwzględnieniem ręcznej korekty ogranicz prędkość do zakresu 0,8–1,2 i wyświetl osiągnięte BPM. Na pierwszej karcie pozostaw wpisywanie celu i suwak 60–85 BPM co 1 BPM. Na drugiej pokaż weryfikację plików. Zachowuj zgodność z poprzednimi zapisami. Rozdziel ustawienia domyślne, ostatnio uruchomiony plan i nazwane profile. Nadpisanie profilu wymaga potwierdzenia. Pozostałe zmiany szkicu obowiązują od następnego przełączenia. Wybór stylu startowego musi działać we wszystkich trybach bez zamiany kart. Każdy styl ma własną kolejkę, rundę losowania i pozycję w secie. Nie modyfikuj plików na dysku przy operacjach na kolejce. Hybryda z opcją „Graj od razu” liczy kolejne pełne bloki od podanej godziny pierwszej zmiany. Przed zmianą tych reguł sprawdź scenariusze w `tests/player.test.mjs`.

## Dźwięk

Do okna dla sali przekazuj tylko styl, kolejny styl, status, plan, licznik i postęp. Nigdy nie przekazuj tytułów, danych plików ani błędów odtwarzaczy. Zamknięcie tego okna nie może zatrzymać automatu.

Korekta „Tylko ten utwór” należy do bieżącego odtworzenia. Zachowuj ją przy pauzie i usuwaj po zmianie nagrania. Po automatycznym ÷2 przy przyspieszeniu ponad 10% zachowaj oryginalną prędkość do ręcznego potwierdzenia rytmu.

W Studio przycisk „Zastosuj tempo” zatwierdza tylko tempo wybranego stylu, również gdy czekają zmiany planu. Zachowuj pozycję, godzinę przełączenia i pomiary dla nowych nagrań w kolejce. Wyrównanie poziomu i przejścia piosenek są opcjami lokalnymi, domyślnie wyłączonymi. Uwzględniaj suwak użytkownika przy każdej zmianie głośności. Do analizy używaj tylko lokalnych plików. Nie zapisuj przebiegów ani próbek audio w profilach.

## Niezawodność

- Przy odzyskiwaniu sesji zachowuj kolejność losowania i pozycje lokalnych nagrań. Zwykłe zatrzymanie usuwa zapis awaryjny.
- Nie zapętlaj prób przy niedostępności obu źródeł. Wyklucz równoległe odtwarzanie po niepotwierdzonej pauzie.
- Profile do przeniesienia zawierają nazwy nagrań. Dostęp do plików wymaga wyboru ich na nowym urządzeniu.
- Wdrożenie 0.8.1 testuje aktualizację z 0.8.0 w zadaniu oznaczonym `[upgrade-test]`. Do kolejnego wydania zaktualizuj w workflow identyfikator kompilacji, sumę kontrolną oraz nazwę kontrolki. Sprawdź dostępność poprzedniego instalatora.

- Aktualizacje obsługuje Windows. Nie przyjmuj z interfejsu ścieżek do instalatora, adresów pobierania ani komend. Zachowaj kontrolę wersji, pochodzenia, rozmiaru i sumy SHA-256. Start sesji unieważnia pobranie. Instalacja wymaga jawnego kliknięcia poza aktywną sesją.
- Wydanie publiczne wymaga decyzji właściciela. Oprócz ręcznego uruchomienia w GitHub Actions istnieje ścieżka dla automatyzacji. Zmiana pliku `.github/release.json` na `main` z polami `build` (numer uruchomienia Windows) i `channel` (`preview` albo `stable`) uruchamia publikację. Nie zmieniaj tego pliku przy zwykłym wdrożeniu. Aktualizuj zapasowy odnośnik w `docs/index.html`.

## Weryfikacja zmian

- Z katalogu głównego uruchom `npm ci`, `npm test` oraz `npm run build`. Do testu z generowanymi plikami WAV, edycji Live i symulacji odpowiedzi odtwarzaczy internetowych służy `npm run test:audio`. Skrypt korzysta z Edge lub ze ścieżki do Chromium w `CHROMIUM_PATH`. Instalator buduje GitHub Actions na Windows. Aktualizuj pliki blokady zależności razem ze zmianą ich wersji.

- Dla harmonogramu sprawdzaj co najmniej 10/20 i 15/15 minut, północ, opóźniony koniec piosenki, równoczesne zdarzenia, kilka powrotów do setu oraz edycję i anulowanie planu. Porównaj wyniki z przykładem w README.
- Testy integracji na Windows wykonuj z rzeczywistymi odtwarzaczami. Sprawdź utratę sieci, zamknięcie odtwarzacza i błędny link. Zapewnij czytelny stan i dostęp do sterowania ręcznego. Test symulowany opisz jako symulację.
- Korzystaj z poleceń dostępnych w aktualnym projekcie. Gdy pojawi się kod, dodaj sprawdzone polecenia uruchamiania, testów i budowania do README. Podaj wykonane testy oraz to, czego nie udało się sprawdzić.
- Przy zmianie funkcji aktualizuj odpowiedni dokument i kryteria w ROADMAP. Zachowuj rozróżnienie między planem, testem i wydaniem. Decyzja o licencji jest otwarta.
- Repozytorium jest publiczne. Nie dodawaj tokenów, kluczy podpisu, prywatnych ustawień ani utworów użytkownika. Instalatory publikuj w GitHub Releases. Aktualizację weryfikuj przed instalacją i wykonuj ją poza aktywną imprezą.

## Commity

Pisz komunikaty commitów po angielsku zgodnie z Conventional Commits. Używaj formatu `type(scope): description`. Zakres jest opcjonalny. Dobieraj typ do zmiany, np. `feat`, `fix`, `docs`, `test`, `refactor` lub `chore`.

- `feat(schedule): preview upcoming style changes`
- `fix(player): resume a set from the saved position`
- `docs: clarify the setup flow`
