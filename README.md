<p align="center">
  <img src="assets/brand/Logo/AutoDJ-Shift-Midnight.png" width="760" alt="AutoDJ Shift — Automatic music rotation for dance events.">
</p>

# AutoDJ Shift

AutoDJ Shift automatycznie zmienia dwa style muzyczne na jednej sali. Piosenki wybrzmiewają do końca, a długie sety wracają w miejscu pauzy.

**0.8.2 · wydanie testowe** dla Windows x64 i przeglądarki. Dla obu stylów można wybrać pliki lokalne lub set z linku (SoundCloud i Mixcloud w wersji beta). Na Windows jeden styl może korzystać ze Spotify Desktop w wersji beta. Ustawienia są lokalne. Aplikacja nie wymaga konta AutoDJ Shift.

[Plan rozwoju](ROADMAP.md) · [Identyfikacja wizualna](BRAND.md) · [Praca z kodem](AGENTS.md)

## Pobieranie i instalacja

1. Otwórz [GitHub Releases](https://github.com/Nedved942/autodj-shift/releases) i wybierz wydanie. Jeśli nie ma tam jeszcze plików, zaloguj się na GitHubie i otwórz [kompilację 0.8.2](https://github.com/Nedved942/autodj-shift/actions/runs/52006624631). W **Artifacts** wybierz **AutoDJ-Shift-Windows-x64** i rozpakuj ZIP.
2. Jeśli masz 0.8.1, zatrzymaj automat i zamknij program. Uruchom plik kończący się na `-setup.exe` z tego samego konta Windows. Pozostaw dotychczasowy folder instalacji. Zachowaj dane aplikacji.
3. Otwórz AutoDJ Shift z menu Start. Program korzysta z WebView2. Jeśli go brakuje, instalator może potrzebować internetu. Po aktualizacji sprawdź plan i dostęp do katalogów z muzyką. Wydanie testowe bez certyfikatu może powodować ostrzeżenie Windows.

Możesz również pobrać plik HTML z wydania lub paczkę **AutoDJ-Shift-HTML** z GitHub Actions. Otwórz rozpakowany HTML w Edge lub Chrome. Po odświeżeniu wczytaj zapisany folder lub wybierz pliki ponownie. Zachowaj plik HTML w tym samym miejscu, bo po zmianie adresu przeglądarka może nie widzieć poprzednich ustawień. Wersję przeglądarkową aktualizujesz ręcznie. Nie zamykaj karty podczas imprezy.

### Aktualizacje w Windows od 0.8.0

- Wybierz **Ustawienia → Aktualizacje**. Wersja testowa domyślnie sprawdza aktualizacje przy otwarciu programu. Wyłącz **Sprawdzaj przy uruchomieniu**, aby korzystać tylko z przycisku **Sprawdź teraz**. Opcje aktualizacji zapisują się od razu.
- **Testowy** uwzględnia również wydania stabilne. **Stabilny** pobiera informacje tylko o najnowszym wydaniu stabilnym. Zmiana kanału nie instaluje starszej wersji.
- Kliknij **Pobierz** albo włącz opcjonalne **Pobieraj w tle przed imprezą**. Program porównuje rozmiar i sumę SHA-256 z danymi GitHuba. Plik czeka w pamięci. Zapisz plan i wybierz **Zamknij i zainstaluj**, aby uruchomić instalator. Zwykłe zamknięcie programu usuwa oczekujące pobranie.
- Start imprezy anuluje oczekującą aktualizację. Instalacja jest zablokowana od rozpoczęcia kontroli źródeł do zatrzymania automatu, także przy oczekiwaniu na start i pauzie. Brak internetu nie blokuje muzyki lokalnej.
- Samo dodanie kodu na GitHub nie powoduje dystrybucji. Program zobaczy dopiero opublikowane nowsze wydanie z pasującym instalatorem.

## Pierwsza impreza

W aplikacji przycisk **Instrukcja** otwiera cztery kroki konfiguracji i rozwijaną listę dodatkowych funkcji.

1. Podaj nazwy dwóch stylów. W każdej karcie wybierz pliki lub kliknij **Folder**. Na karcie stylu, który ma rozpocząć imprezę, wybierz **Zacznij tutaj**. Sprawdź oznaczenie **Gra pierwszy** i pierwszy blok na osi czasu.
2. Wybierz **Dokończ utwór** dla piosenek albo **Set · pauza i wznów** dla długiego nagrania. Jeśli set skończy się przed zmianą stylu, program przejdzie do kolejnego pliku z tej kolejki lub powtórzy jedyny plik.
3. Wybierz tryb w sekcji **Harmonogram** i kliknij **Uruchom automat**. Ustawienia są zapisywane przy starcie i po zatwierdzeniu zmian. Nie przenoś wybranych plików w trakcie imprezy.

| Tryb | Działanie |
| --- | --- |
| Bloki czasowe | Start od razu. Każdy styl dostaje pełny zadany czas, np. 10 i 20 minut. Ręczna pauza zatrzymuje odliczanie. |
| Hybrydowy | Wybierz „Start o godzinie” albo „Graj od razu”. W drugim wariancie wpisz godzinę pierwszej zmiany. Długości kolejnych bloków wyznaczają stałe godziny przełączeń. |
| Konkretne godziny | Podajesz kolejno godziny dla naprzemiennych stylów. Plan może przejść przez północ. Po ostatniej zmianie muzyka gra do zatrzymania. |

Po otwarciu planu, profilu lub trybu godzinowego aplikacja sprawdza pierwszą godzinę. Jeżeli minęła i kolejny taki termin wypada jutro za ponad 12 godzin, proponuje start za co najmniej 5 minut i przesuwa kolejne godziny o ten sam odstęp. Przy „Graj od razu” proponuje pierwszą zmianę po czasie pierwszego stylu, co najmniej za 5 minut. Możesz ręcznie wpisać bliższą godzinę. Przejście np. z 23:55 na 00:10 pozostaje prawidłowe. Jeśli właśnie trwa wskazana minuta, automat ruszy od razu. Przed startem sprawdź komunikat „dzisiaj” albo „jutro”. Pauza nie przesuwa zaplanowanych godzin. Po wyjątkowo długim utworze program pomija bloki, które już minęły.

**Przykład** · Jest 21:53. W trybie hybrydowym wybierasz „Graj od razu”, pierwszą zmianę o 22:00 i bloki po 20 minut. Bachata rusza po kliknięciu „Uruchom automat”. Piosenka kończy się o 22:02. Set zouka gra przez 18 minut do 22:20. Bachata wraca do 22:40 lub do końca ostatniej piosenki. Przy kolejnym powrocie set wznowi się od 18:00 nagrania.

## Profile i ustawienia

- Wybierz **Profile**, podaj nazwę, np. „Piątek · Bachata i Zouk”, i kliknij **Zapisz profil**. Możesz zapisać nawet sam harmonogram. Przed kolejną imprezą kliknij **Wczytaj** obok nazwy. Sprawdź godzinę startu i wybierz **Uruchom automat**.
- Profil obejmuje oba style, kolejność i losowanie, tempo, źródła, linki, przejścia, harmonogram i styl startowy. Windows zachowuje ścieżki do nagrań. Zmiana nazwy lub lokalizacji pliku może wymagać ponownego wyboru muzyki. W HTML po odświeżeniu wskaż te same pliki w ten sam sposób. Jeśli program rozpozna wszystkie nagrania, przywróci ich kolejność i BPM.
- Profil jest zapisaną konfiguracją. Wczytanie go rozpoczyna nową sesję. Pozycje setów internetowych na tym urządzeniu są wspólne dla profili, jeśli zgadzają się link i karta stylu. Zmiany w Live trafiają do ostatniego planu. Aby zaktualizować profil po imprezie, zatrzymaj automat i zapisz plan pod tą samą nazwą. Program zapyta o nadpisanie. Usunięcie profilu zachowuje pliki na dysku.
- W **Ustawieniach** wybierzesz, czy program ma przywracać ostatnio uruchomiony plan i rozwijać oś czasu w Live. Ustawisz też domyślne foldery obu kart oraz czas wyciszenia. Domyślne minuty dotyczą nowych planów tworzonych przez **Profile → Nowa impreza**. Zmiana domyślnego przejścia aktualizuje również obecny formularz.

### Przenoszenie profilu na drugi komputer

W **Profilach** kliknij ikonę pobierania przy zapisie. Plik JSON zawiera nazwy nagrań, linki do setów i konfigurację. Przed udostępnieniem sprawdź, czy chcesz przekazać zapisane adresy. Muzykę przenieś oddzielnie. Na drugim komputerze wybierz **Profile → Importuj**, następnie **Wczytaj** i wskaż pliki. Gdy wszystkie nazwy są jednoznaczne, program odtworzy kolejność i BPM. Przy powtarzających się nazwach sprawdź listę ręcznie. Import pod zajętą nazwą tworzy kopię z numerem.

## Tempo i BPM

1. Wskaż lokalne nagrania. Kliknij **Tempo** na wybranej karcie. Wpisz cel od 30 do 300 BPM lub użyj suwaka od 60 do 85 BPM z krokiem 1. Przed zatwierdzeniem możesz wybrać **Oryginalne tempo**. Ustawienie dotyczy całego stylu. Spotify i sety z linków zachowują własne tempo.
2. **Sprawdź utwory** mierzy brakujące BPM i pokazuje osiągalne tempo dla wybranego celu. Analiza obejmuje pliki od 8 sekund do 12 minut, do 100 MiB. Od 36 sekund program porównuje trzy fragmenty po 24 sekundy. W każdym wybiera kanał o większej energii. Gdy pomiary są rozbieżne, a różnicy nie tłumaczy podwójny rytm, możesz wpisać BPM samodzielnie. Dla długiego seta wpisz BPM ręcznie, jeśli rytm jest stały. Bez znanego BPM program odtwarza oryginał.
3. Przy celu 70 BPM tryb **Auto** interpretuje pomiar 140 jako 70 BPM. Dla wyższych celów potrafi też podwoić za niski odczyt. To przybliżenie. Sprawdź wynik ze słuchu i wybierz **×1**, **÷2** lub **×2**, aby ustalić sposób liczenia rytmu. Samo przeliczenie pulsu nie zmienia dźwięku.
4. Program dopasowuje prędkość z korekcją wysokości dźwięku do granicy ±20%. Przy celu 70 BPM i oryginale 100 BPM osiągnie 80 BPM. Przy celu 85 BPM i oryginale 60 BPM osiągnie 72 BPM. W Live widać rzeczywiste tempo po przeliczeniu.
5. Wybierz **Zastosuj tempo**. Podczas imprezy użyj **Edytuj plan** i na końcu **Wprowadź zmiany**. Prędkość zmieni się bez restartu utworu. Czas na pasku pokazuje pozycję w pliku, a odliczanie do końca uwzględnia szybkość odtwarzania.

Przy wczytaniu planu z 0.4.0 wcześniejsza stała zmiana procentowa zostanie wyłączona. Zapisane wartości BPM i cele w trybie BPM pozostaną dostępne. Sprawdź je przed pierwszą imprezą po aktualizacji.

## Dźwięk w Studio

W trakcie imprezy kliknij **Studio**. Na karcie z lokalnymi nagraniami wybierz **Tempo** albo wartość BPM. Ustaw cel i kliknij **Zastosuj tempo**. Zmiana obejmuje cały styl i działa od razu. Pozycja, godzina przełączenia i oczekujące zmiany kolejki zostają zachowane. **Anuluj** pozostawia poprzednie tempo. Przycisk pokazuje cel, a pod falą widać wynik dla pliku.

Pod falą znajdziesz oryginalne BPM pliku, sposób przeliczenia rytmu i wynik. **Tylko ten utwór** pozwala wpisać poprawne BPM, wybrać rytm i ustawić cel. Kliknij **Zastosuj do utworu**. Zmiana przetrwa pauzę, a kolejny utwór wróci do ustawień stylu. Aby usunąć korektę wcześniej, wybierz **Zmień tempo utworu → Wróć do tempa stylu**. Korekta jednego odtworzenia nie trafia do profilu. Komunikat o brakujących pomiarach zobaczysz tylko w Studio.

**Sprawdź rytm** oznacza, że automatyczne podzielenie pomiaru przez dwa wymagałoby przyspieszenia o ponad 10%. Program zachowuje wtedy oryginalną prędkość. Przykładowo przy pomiarze 120 BPM i celu 72 BPM sprawdź, czy puls ma rzeczywiście 60 BPM. Jeśli tak, wybierz ręcznie **÷2**. Wciąż obowiązuje limit ±20%.

Kolor fali pokazuje odtworzoną część nagrania. Dla źródeł zewnętrznych, plików powyżej 12 minut lub 100 MiB oraz przy braku danych pozostaje pasek postępu. Analiza odbywa się lokalnie i nie zmienia plików.

Przed startem rozwiń **Ustawienia → Dźwięk plików lokalnych**. Obie opcje są domyślnie wyłączone. Zapisują się na urządzeniu niezależnie od profilu.

- **Wyrównuj głośność nagrań** mierzy średni poziom sygnału w oknach po 400 ms, pomijając ciche fragmenty. Dla całego pliku program stosuje stałe tłumienie do 12 dB w kierunku −18 dBFS RMS. Ciche pliki zachowują swój poziom. To przybliżenie, a odczuwalna głośność nadal może się różnić. W Studio sprawdzisz korektę w dB. Suwak pozwala dodatkowo wyciszyć styl. Przy dużych kolejkach włącz analizę odpowiednio wcześnie.
- **Przejścia między piosenkami** pozwalają wybrać 1–4 sekundy. Plik cichnie do faktycznego końca, następny stopniowo nabiera głośności. Nagrania nie nakładają się. Każda faza obejmuje najwyżej ćwierć długości utworu. Czas uwzględnia zmianę prędkości. Ręczne pominięcie przełącza utwór od razu. Sety mają osobne ustawienie w planie.

## Ciągłość muzyki i odzyskiwanie sesji

- Przy starcie program sprawdza metadane plików, stan Spotify i dostępność sieci dla linków. Możesz anulować sprawdzanie. Uszkodzenia w środku utworu i dostępność konkretnego seta mogą ujawnić się dopiero podczas odtwarzania.
- Program pomija plik zgłaszający błąd, jeśli jest kolejny. W **Ustawieniach** możesz włączyć zmianę stylu po wyczerpaniu dostępnych utworów lub awarii seta internetowego. W razie błędu obu źródeł program zatrzyma próby. Bez potwierdzenia pauzy odtwarzacza zewnętrznego oraz w ostatnim bloku bez następcy wymagana jest interwencja. **Historia błędów** przechowuje lokalnie do 40 ostatnich wpisów.
- Windows podczas sesji okresowo przeciwdziała automatycznemu uśpieniu. Zamknięcie pokrywy laptopa lub ręczne uśpienie mogą przerwać imprezę.
- W razie nieoczekiwanego zamknięcia kliknij **Odzyskaj sesję**. Program zapisuje lokalnie stan co około 3 sekundy. Wznowienie korzysta z ostatniej pozycji plików i kolejności losowania. W blokach czasowych przerwa nie zużywa pozostałego czasu. Przy trybach godzinowych obowiązuje zegar. Spotify korzysta ze stanu swojej aplikacji. Dla seta internetowego program próbuje przywrócić ostatnią zapisaną pozycję.
- HTML wymaga ponownego wskazania tych samych nagrań i odtwarza ostatni aktywny plan. Windows przechowuje też oczekujące zmiany. Zakończenie przez **Zatrzymaj** usuwa zapis awaryjny.

## Pliki i foldery

- Kliknij nazwę wczytanego pliku, aby otworzyć kolejkę. Przeciągnij utwór, przesuń go strzałkami lub kliknij **Sortuj A–Z**. **Dodaj pliki** uzupełnia kolejkę, a **Zmień pliki** i **Zmień folder** zastępują jej zawartość. Usunięcie pozycji z kolejki pozostawia plik na dysku.
- Włącz **Odtwarzanie losowe** osobno w każdej kolejce lub użyj przycisku z dwiema skrzyżowanymi strzałkami na karcie. Każda pozycja zagra raz w rundzie. Przy co najmniej dwóch pozycjach kolejna runda zaczyna się innym utworem niż ten, który zamknął poprzednią. Wyłączenie losowania przywraca ręcznie ułożoną listę.
- **Folder** wczytuje również podfoldery. Aplikacja wybiera pliki MP3, WAV, OGG, M4A, AAC, FLAC, Opus i WebM. Odtworzenie konkretnego pliku zależy od kodeków dostępnych na urządzeniu.
- Po wskazaniu folderu użyj **Ustaw jako domyślny**. Każdy styl ma własny folder. Ten wybór zapisuje się od razu, niezależnie od zatwierdzenia harmonogramu. **Wczytaj domyślny** ponownie skanuje folder. Po odświeżeniu HTML pierwszeństwo ma odtworzenie całej zapisanej kolejki. Aby zobaczyć również nowe utwory, otwórz kolejkę i wybierz **Zmień folder**. Przycisk × obok nazwy usuwa skrót.
- Na Windows po uruchomieniu automatu zapamiętujemy ścieżki i kolejność plików. Domyślna ścieżka pomaga również przy następnym wyborze plików. W przeglądarce możemy zapamiętać folder, jeżeli środowisko pozwala zapisać do niego dostęp. Przy ponownym wczytaniu przeglądarka może poprosić o zgodę. Gdy funkcja zapisu jest niedostępna, wskaż folder ręcznie.

## Sterowanie podczas imprezy

- **Live** pokazuje bieżący styl, licznik i następny blok. **Oś czasu** rozwija podgląd planu. **Studio** pokazuje oba odtwarzacze w tej samej sesji. Dla plików lokalnych i SoundCloud możesz zmienić głośność każdego stylu bez zmiany głośności systemowej. Ustawienie dotyczy bieżącej sesji.
- **Zmień godzinę** pozwala wpisać godzinę najbliższej zmiany lub skorygować ją o 5 minut. Po kliknięciu **Wprowadź zmiany** licznik i oś reagują od razu. W trybie hybrydowym od nowej godziny liczą się kolejne zmiany. W trybie „Konkretne godziny” późniejsze punkty zostają na swoich miejscach.
- **Po tym utworze** pozwala przejść do drugiego stylu po końcu aktualnej piosenki. Dla seta **Zmień teraz** zatrzymuje go i przełącza styl. Podanie trwającej minuty daje ten sam efekt. Program odrzuci minioną godzinę, jeśli oznaczałaby czekanie do jutra przez ponad 12 godzin.
- **Poprzedni utwór** cofa w lokalnej kolejce, również losowej. Po osiągnięciu granicy bloku poczekaj na zmianę stylu. W Spotify działanie zależy od odtwarzacza. Set z linku nie ma kolejki utworów.
- **Następny utwór** przechodzi do następnej pozycji. Jeśli minął już czas bloku lokalnego, zakończenie utworu uruchamia zmianę stylu.
- **Edytuj plan** otwiera formularz bez zatrzymywania muzyki. Zmiana liczby minut aktywnego stylu przelicza trwający blok od jego początku (w hybrydzie od godziny planowanej). Wpisanie godziny najbliższej zmiany zastępuje to wyliczenie. Po zatwierdzeniu czas i ustawienia przejścia aktualizują się od razu. Nowa kolejka, losowanie oraz nazwa stylu obowiązują od przełączenia. **Anuluj** odrzuca szkic. Tryb i rodzaj źródła zmienisz po zatrzymaniu automatu.
- **Wyciszaj sety przy zmianie** pokazuje suwak od 1 do 8 sekund. Domyślnie set cichnie przez ostatnie 3 sekundy bloku i wraca do wybranego poziomu w ciągu 3 sekund od wznowienia. Efekt dotyczy automatycznych zmian seta. Piosenki nadal wybrzmiewają do końca. Dla SoundCloud wysyłamy również polecenia głośności. Dla Mixcloud używamy pauzy bez wyciszenia.

### Ekran dla sali i praca w tle

W Live lub Studio kliknij **Ekran dla sali**. W Windows użyj **Win + P → Rozszerz**, przeciągnij nowe okno na telewizor i dopasuj jego rozmiar. Dwuklik włącza lub wyłącza pełny ekran. W przeglądarce zezwól na otwarcie okna.

Okno otwiera się w rozmiarze 640 × 240. Pokazuje aktualny i kolejny styl, a po prawej kołowy licznik z godziną zmiany. Kolor fali i pierścienia odpowiada aktywnemu stylowi. W pionie licznik przechodzi pod nazwy stylów. Jeśli o godzinie zmiany piosenka wciąż gra, pierścień pokazuje jej postęp, a licznik odlicza czas do jej końca z uwzględnieniem prędkości odtwarzania. Gdy źródło nie podaje długości, pojawi się kreska. Tytuły, ścieżki i komunikaty techniczne pozostają w oknie organizatora.

W Windows podczas aktywnej sesji **×** minimalizuje główne okno do paska zadań. Możesz zamknąć sam ekran dla sali bez przerywania muzyki. Aby zakończyć aplikację, wróć z paska zadań, zatrzymaj automat i zamknij okno. W HTML pozostaw otwartą kartę organizatora.

## SoundCloud i Mixcloud · beta

1. Kliknij **Set z linku** i wklej pełny adres pojedynczego nagrania. Wpisz nazwę albo wybierz **Pobierz opis**. Program zapyta serwis o tytuł, autora i okładkę, a w Mixcloud również o długość. Gdy opis jest niedostępny, możesz nadal użyć linku.
2. **Zapisz link** dodaje set do lokalnej biblioteki obu stylów. Gwiazdka przenosi go na górę listy. Szukaj po nazwie, autorze, serwisie lub adresie. **Ulubione** zawężają wyniki do oznaczonych setów. Możesz też zapisywać inne adresy HTTP i HTTPS.
3. Kliknij **Użyj seta**, a następnie **Uruchom automat**. Jeśli serwis wymaga kliknięcia, użyj przycisku odtwarzania w jego panelu pod widokiem Live. Do pauzy podczas imprezy używaj przycisków AutoDJ Shift.
4. Przed imprezą sprawdź pełną rotację. Przy chwilowej przerwie w przesyłaniu danych w Live zobaczysz stan połączenia. Jeśli odtwarzacz przestanie odpowiadać, wybierz **Ponów** lub **Pomiń set**. Przy braku potwierdzenia pauzy program zamknie odtwarzacz i zgłosi problem.

**Powrót po zamknięciu** · Program przechowuje lokalnie do 200 ostatnich pozycji według dokładnego adresu i karty stylu. Zatrzymanie automatu zachowuje pozycję. Przy ponownym otwarciu linku zobaczysz punkt wznowienia. Jeśli serwis nie potwierdzi przewinięcia, **Ponów** zachowa zapis, a **Od początku** go skasuje dla tej karty. Po naturalnym zakończeniu seta program zeruje pozycję.

**Prywatność** · Sam zapis linku nie pobiera nagrania. „Pobierz opis” wysyła zapytanie do serwisu. Wyświetlanie okładek i odtwarzanie łączą się z zewnętrznymi usługami. Usunięcie linku z biblioteki pozostawia plan, profile i pozycje bez zmian. Pozycje nie są eksportowane z profilem.

Obsługa dotyczy pojedynczych setów dostępnych do osadzenia. Skrócone linki, prywatne nagrania, ograniczenia konta lub przeglądarki i brak sieci mogą uniemożliwić odtwarzanie. Wyszukiwarka obejmuje tylko zapisane sety. Dokumentacja odtwarzaczy [SoundCloud](https://developers.soundcloud.com/docs/api/html5-widget) i [Mixcloud](https://www.mixcloud.com/developers/widget/).

## Spotify Desktop · beta

1. W Windows otwórz Spotify Desktop. Uruchom playlistę na tym samym komputerze i wstrzymaj ją. Na czas próby wyłącz przenikanie utworów i powtarzanie jednego utworu.
2. W jednej z kart wybierz **Spotify Desktop · beta** i kliknij **Sprawdź Spotify**. Dla drugiego stylu wybierz lokalną muzykę lub set z linku.
3. Sprawdź pełną rotację przed imprezą. Zakończ sesję przyciskiem **Zatrzymaj** przed zamknięciem okna.

Program odczytuje sesję multimedialną Windows. Gdy po restarcie Spotify pozostaje kilka sesji, wybiera w pierwszej kolejności odtwarzającą, potem wstrzymaną. Przy przejściowym błędzie przed końcem bloku ponawia odczyt stanu do dwóch razy. Nie powtarza automatycznie polecenia pominięcia utworu. Przycisk „Sprawdź Spotify” pokazuje tytuł i pozycję, gdy są dostępne. Jeżeli w chwili kliknięcia „Następny utwór” trwa odczyt stanu, program zapamiętuje jedno żądanie pominięcia. Po upływie bloku wykrywa zmianę tytułu i artysty, wstrzymuje Spotify i próbuje cofnąć nowy utwór do początku. Krótki fragment kolejnego utworu może być słyszalny. Przy identycznych tytułach dodatkowym sygnałem jest powrót z końca nagrania do pierwszych sekund. Ręczne przewinięcie, brak sesji lub opóźnienie raportowania mogą utrudnić wykrycie zmiany. Jeśli Spotify nie potwierdzi pauzy, program zgłosi problem i nie rozpocznie równoległego odtwarzania.

## Zakres prób

Testy logiki obejmują oba style startowe, kolejki, losowanie, głośność, przejścia, opóźnienia, północ, pauzę, edycję i błędy źródeł. Test przeglądarkowy odtwarza wygenerowane pliki WAV i sprawdza wznowienie seta. Test folderów wczytuje tymczasowe drzewo katalogów w Chromium. Testy okna wyboru plików Windows i integracji zewnętrznych używają symulowanych odpowiedzi. Pozostają próby pełnej rotacji z rzeczywistym kontem Spotify i obiema usługami internetowymi, na Windows 10 i 11 oraz dłuższy odsłuch na sali.

[Prototyp projektowy](prototypes/AutoDJ-Shift-Live.html) pozostaje wcześniejszą makietą bez dźwięku. Testy obejmują pomiar BPM i jego korektę, odczyt poprzedniego formatu, przenoszenie profili, pomijanie błędnego pliku i odtworzenie pozycji po przerwaniu sesji.

Od wersji 0.6.0 testy symulują też odczyt danych nagrania, osobne pozycje po odświeżeniu, odmowę przewijania i błędy komunikacji ze Spotify. Podczas prób z publicznymi setami odczytano dane nagrań i odebrano komunikaty z obu odtwarzaczy. Pełny odsłuch i wznowienie na rzeczywistych usługach wymagają sprawdzenia na komputerze organizatora.

Testy 0.7.0 obejmują zmianę tempa w Studio bez ponownego startu, widoczną falę, korektę głośności i wyciszenie suwakiem, niezależne tempo obu kart, pomiar z różnymi kanałami oraz zachowanie końca piosenki. Próby na plikach testowych nie potwierdzają skuteczności pomiaru dla każdego gatunku. Przed imprezą sprawdź kilka własnych nagrań o różnej dynamice.

Test ekranu dla sali w 0.8.2 obejmuje sześć rozmiarów okna, w tym 300 × 170, pion i Full HD. Sprawdza widoczność nazw, kształt pierścienia oraz przejście do odliczania końca piosenki.

Testy 0.8.1 obejmują m.in. nieaktualną godzinę, cofanie na granicy rund losowania, ochronę przed przyspieszeniem po automatycznym podziale BPM i korektę w trakcie odtwarzania. W przeglądarce sprawdzamy też odliczanie w osobnym oknie, trzy rozmiary i brak tytułów na ekranie dla sali.

Testy 0.8.0 sprawdzają wybór kanału, odrzucanie niepoprawnych danych i uszkodzonych plików, blokadę podczas sesji oraz zgodę na uruchomienie instalatora. W teście interfejsu odpowiedzi Windows są symulowane. Pełny test pobierania z aplikacji wymaga opublikowania kolejnego wydania.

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
| `npm run preview:audience` | Podgląd bez muzyki w `portable/audience/index.html`. Strzałki zmieniają styl, spacja przełącza licznik na koniec utworu, dwuklik włącza pełny ekran. |
| `npm run test:audio` | Test WAV, tempa, profili, folderów, kolejki, edycji Live i symulowanych odtwarzaczy w Edge lub Chromium wskazanym przez `CHROMIUM_PATH` |
| `cargo test --release --locked --manifest-path src-tauri/Cargo.toml` | Testy mechanizmu aktualizacji na Windows po zbudowaniu interfejsu |
| `node prototypes/live.test.cjs` | Test makiety projektowej |

Do aktualizacji czystej kopii na gałęzi `main` użyj `git pull --ff-only` oraz `npm ci`. Instalatory testowe tworzy [GitHub Actions](.github/workflows/windows.yml). Decyzja o licencji projektu pozostaje otwarta.

### Wydawanie kolejnej wersji

1. Uruchom [Windows](.github/workflows/windows.yml) na gałęzi `main` z testem aktualizacji. Wymagane są udane zadania `app`, `browser` i `upgrade`. Zapisz numer uruchomienia z adresu strony.
2. W GitHub Actions wybierz **Publish release → Run workflow**, podaj numer i wybierz `preview` lub `stable`. To operacja publiczna. Procedura używa przetestowanego instalatora i HTML z tego uruchomienia. Zapisuje sumy SHA-256 i poświadczenie pochodzenia plików, a następnie tworzy wydanie z tagiem `vX.Y.Z`. Używaj nowego numeru dla każdego wydania.
3. Po publikacji sprawdź oba odnośniki na [stronie pobierania](docs/index.html) oraz aktualizację na komputerze z poprzednią wersją. Plik strony można też otworzyć lokalnie lub wdrożyć jako statyczny katalog `docs`.

**Podpis Windows** · Jeśli masz odpowiedni certyfikat z kluczem do podpisywania kodu w PFX, dodaj w sekretach GitHub Actions `WINDOWS_CERTIFICATE_BASE64` oraz `WINDOWS_CERTIFICATE_PASSWORD`. Konfiguracja dotyczy kompilacji z gałęzi `main`. Przy braku obu sekretów powstaje instalator bez podpisu Authenticode. Podanie tylko jednego przerywa kompilację. Kontrola SHA-256 w aplikacji opiera się na metadanych GitHuba. Podpis Authenticode i poświadczenie pochodzenia z GitHub Actions są osobnymi mechanizmami.
