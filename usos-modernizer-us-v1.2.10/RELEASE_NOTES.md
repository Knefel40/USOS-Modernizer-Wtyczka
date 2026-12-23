# Release notes — USOS Modernizer UŚ 1.2.10

## Ukrywanie numeru telefonu w karcie profilu

- Zastępuję numer telefonu będący bezpośrednim tekstem elementu `.local-unvisible-notice` znacznikiem `[UKRYTO]`.
- Zachowuję zagnieżdżony `.local-inline-container` oraz ikonę kłódki bez zmian.
- Maskowanie działa również dla treści ładowanych dynamicznie i nie wymaga włączania szerokiej anonimizacji danych wrażliwych.
- Po wyłączeniu rozszerzenia przywracam oryginalny tekst numeru.
- Wersja 1.2.10 bazuje na stabilnym kodzie wydania 1.2.3.

---

# Release notes — USOS Modernizer UŚ 1.2.3

## Poprawki anonimizacji na profilach pracowników

- Maskuję nazwisko pracownika w aktywnej pozycji menu bocznego również wtedy, gdy USOS zmienia sposób nawigacji lub parametry URL.
- Oznaczam mini-plan pracownika jako wyłączony z anonimizacji; nazwy zajęć, typy zajęć, godziny i dni pozostają czytelne.
- Rozpoznaję obszar mini-planu w złożonym drzewie DOM, także przez granice otwartego Shadow DOM.
- Wyłączam elementy mini-planu z reguł wykrywania pól osobowych i maskowania atrybutów.
- Zachowuję anonimizację nazwisk w innych częściach profilu i szczegółach USOS.

# Release notes — USOS Modernizer UŚ 1.2.2

## Dalsze poprawki anonimizacji

- Ukrywam nazwę zalogowanego konta na pasku USOS także wtedy, gdy jest przekazywana przez atrybut `logged-user` komponentu `cas-bar`; zabezpieczam jednocześnie widoczną wartość w otwartym Shadow DOM.
- Ukrywam nazwę pracownika wyświetlaną jako zaznaczony dynamiczny wpis w lewym menu profilu.
- Wyłączam ogólne maskowanie tekstu wewnątrz wygenerowanej agendy mini-planu pracownika, aby nie zastępować nazw przedmiotów i etykiet kafelków znacznikiem `[UKRYTO]`. Pozostałe obszary profilu nadal podlegają anonimizacji.
- Zachowuję anonimizację nazwisk prowadzących w szczegółach i oryginalnych elementach planu, poza wygenerowaną agendą.
- Rozszerzam testy regresji o atrybut `logged-user`, otwarty Shadow DOM paska logowania, wybrany element menu bocznego i zawartość mini-planu pracownika.
- Anonimizacja pozostaje domyślnie wyłączona i ma charakter wyłącznie wizualny.
- Wersja rozszerzenia: `1.2.2` (linia rozwojowa).

# Release notes — USOS Modernizer UŚ 1.2.1

## Korekta anonimizacji

- Naprawiam ukrywanie imienia i nazwiska zalogowanego użytkownika w pasku USOS, także w otwartym Shadow DOM.
- Naprawiam ukrywanie numeru albumu w układach listy, gdzie etykieta i wartość są osobnymi elementami.
- Zawężam wykrywanie nazwisk do wiarygodnych kontekstów osobowych; nie maskuję dowolnych wielowyrazowych nagłówków.
- Usuwam kolizje skrótów z normalnymi słowami, np. fragmentu „tel” w słowie „intelektualnej”.
- Zachowuję komunikaty „brak danych” i neutralne przyciski kontaktowe; ukrywam właściwy adres e-mail lub numer telefonu.
- Dodaję testy regresji obejmujące shadow DOM, pary etykieta/wartość, treści dynamiczne oraz przywracanie danych po wyłączeniu.
- Anonimizacja pozostaje domyślnie wyłączona i ma charakter wyłącznie wizualny.
- Wersja rozszerzenia: `1.2.1` (linia rozwojowa).

---

# Release notes — USOS Modernizer UŚ 1.2.0

## Tryb prywatności i anonimizacja danych

- Dodaję do panelu rozszerzenia opcjonalny przełącznik „Anonimizacja danych wrażliwych”; domyślnie pozostaje wyłączony.
- Ukrywam rozpoznane imiona i nazwiska na podstawie etykiet pól, nagłówków tabel, profili osób, linków do katalogu osób oraz nazw powiązanych elementów. Rozpoznane nazwiska są następnie ukrywane również w innych widocznych miejscach strony.
- Maskuję adresy e-mail, numery PESEL, identyfikatory ORCID, numery albumów i indeksów, numery dokumentów, numery kart, telefony, adresy, daty urodzenia oraz numery rachunków w rozpoznanych polach.
- Rozmywam rozpoznane zdjęcia profilowe i ukrywam zawartość pól kontaktowych/formularzy, jeśli wskazują na dane osobowe.
- Obejmuję główny dokument, dostępne otwarte Shadow DOM oraz ramki same-origin. Obserwuję również elementy doładowywane dynamicznie.
- Po wyłączeniu trybu przywracam zmienione teksty, atrybuty, odnośniki i style pól/zdjęć.
- Funkcja ma charakter wizualny; nie usuwa danych z USOS, żądań sieciowych, pamięci strony ani narzędzi deweloperskich. Nie obejmuje zamkniętych Shadow DOM, ramek cross-origin, dokumentów PDF renderowanych poza DOM ani treści wypalonych w obrazie/canvas.
- Wersja rozszerzenia: `1.2.0` (linia rozwojowa).

---

# Release notes — USOS Modernizer UŚ 1.1.4

## Poprawki mini-planu na pulpicie

- Naprawiono etykiety dni tygodnia w agendach mini-planów na pulpicie. Rozpoznawanie opiera się teraz na jawnych atrybutach dnia lub dacie; jeśli USOS nie udostępnia tych danych, używana jest kolejność kolumn od poniedziałku.
- Usunięto przeszukiwanie tekstu całego komponentu i jego Shadow DOM oraz dopasowywanie skrótów jako fragmentów słów. To powodowało fałszywe rozpoznawanie „Piątku” dla wszystkich kolumn.
- Zachowano poprawkę przypisywania dni na profilach pracowników z wersji 1.1.3.
- Wersja rozszerzenia: `1.1.4` (linia rozwojowa).

---

# Release notes — USOS Modernizer UŚ 1.1.3

## Poprawki profilu pracownika

- Naprawiono przypisywanie dni tygodnia w agendzie mini-planu. Etykiety są pobierane z jawnych metadanych dnia, a gdy ich brak — z kolejności kolumn poniedziałek–niedziela. Usunięto ryzykowne wyszukiwanie skrótów w całej treści Shadow DOM, które powodowało oznaczanie wszystkich dni jako piątku.
- Ukrywana jest cała oryginalna klikalna miniatura USOS, a nie tylko wewnętrzny element `usos-timetable`; usuwa to duplikat i zapobiega rozjeżdżaniu układu profilu.
- Dodano odnośnik „Pełny plan”, aby zachować dostęp do oryginalnej strony planu pracownika.
- Gdy miniatura USOS nie udostępnia nazwy przedmiotu, agenda pokazuje rozpoznany typ zajęć zamiast ogólnego napisu „Zajęcia”.
- Przy wyłączeniu modernizacji profili przywracany jest oryginalny element wraz z jego wcześniejszym stylem wyświetlania.

## Wersja i zgodność

- Wersja rozszerzenia: `1.1.3` (linia rozwojowa).
- Manifest V3; zachowano istniejące moduły, ustawienia i logo.
