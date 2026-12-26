import {X} from 'lucide-react'
export function Guide({close}:{close:()=>void}){
  return <div className="guide stack">
    <div className="row"><h2>Instrukcja</h2><button aria-label="Zamknij instrukcję" onClick={close}><X/></button></div>
    <h3>Prosta instrukcja użycia</h3>
    <ol>
      <li><b>Wybierz muzykę</b> na obu kartach. Dodaj pliki, folder lub set z linku. W Windows możesz też wybrać wstrzymane Spotify na jednej karcie.</li>
      <li>Ustaw <b>Dokończ utwór</b> dla piosenek. Dla długiego miksu wybierz <b>Set · pauza i wznów</b>.</li>
      <li>Kliknij <b>Zacznij tutaj</b> przy pierwszym stylu. Ustaw minuty, np. 20 i 10. Wybierz <b>Bloki czasowe</b>, żeby zacząć od razu.</li>
      <li>Sprawdź oś czasu i kliknij <b>Uruchom automat</b>. W Live zmienisz godzinę lub edytujesz plan bez zatrzymywania muzyki.</li>
    </ol>
    <details><summary>Dodatkowe funkcje</summary>
      <ul>
        <li><b>Hybrydowy</b> utrzymuje stałe godziny zmian. Wybierz „Graj od razu” i podaj pierwszą zmianę. „Konkretne godziny” pozwalają wpisać wszystkie ręcznie.</li>
        <li><b>Set z linku</b> pozwala zapisać adres. „Pobierz opis” pobierze dostępne dane z serwisu. Kliknij gwiazdkę, aby dodać ulubiony set. Wyszukiwarka obejmuje Twoją listę.</li>
        <li><b>Powrót do seta</b> korzysta z ostatniej pozycji tej karty. Kliknij „Od początku”, aby ją usunąć. Przy utracie połączenia wybierz „Ponów” albo „Pomiń set”.</li>
        <li><b>Tempo</b> dopasowuje pliki do celu. Wpisz BPM lub przesuń suwak. W „Sprawdź utwory” popraw pomiar, np. ÷2 dla 140 → 70. Przy limicie ±20% zobaczysz osiągalne BPM.</li>
        <li><b>Kolejka</b> otworzy się po kliknięciu nazwy nagrania. Przeciągnij utwory lub włącz losowanie.</li>
        <li><b>Profile</b> zapisują konfigurację. Po imporcie z innego komputera wskaż pliki ponownie.</li>
        <li><b>Studio</b> pokazuje oba odtwarzacze. Przy plikach lokalnych kliknij Tempo lub wartość BPM. „Zastosuj tempo” działa od razu. „Tylko ten utwór” zmienia tempo bieżącego odtworzenia. Przy „Sprawdź rytm” zweryfikuj BPM pliku i wybierz ×1, ÷2 albo ×2. Bez potwierdzenia dużego przyspieszenia po automatycznym ÷2 utwór gra w oryginale.</li>
        <li><b>Ekran dla sali</b> otwiera okno bez tytułów utworów. Przeciągnij je na drugi ekran i powiększ. Dwuklik przełącza pełny ekran.</li>
        <li><b>Praca w tle w Windows</b> · podczas imprezy krzyżyk minimalizuje główne okno. Wróć z paska zadań i zatrzymaj automat, aby zakończyć program.</li>
        <li><b>Dźwięk plików lokalnych</b> w Ustawieniach pozwala ściszać głośniejsze nagrania i łagodnie rozpoczynać oraz kończyć piosenki. Analiza obejmuje pliki do 12 minut i 100 MiB.</li>
        <li><b>Aktualizacje</b> w Ustawieniach aplikacji na Windows pozwalają wybrać kanał i pobrać nową wersję. Instalację rozpocznij po zatrzymaniu automatu.</li>
        <li><b>Ustawienia</b> zawierają foldery, historię błędów i awaryjną zmianę stylu. Po przerwaniu sesji wybierz „Odzyskaj sesję”. Zakończ imprezę przez „Zatrzymaj”.</li>
      </ul>
    </details>
    <button className="primary" onClick={close}>Rozumiem</button>
  </div>
}
