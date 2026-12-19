# USOS Modernizer UŚ — wersja 0.6.1

Rozszerzenie przeglądarki przygotowane wyłącznie dla USOSweb Uniwersytetu Śląskiego:

- https://usosweb.us.edu.pl/

## Nowości w 0.6.1 — gruntowna przebudowa pulpitu studenta

1. **Nowy, właściwy układ strony.** Zamiast kosmetycznego stylowania starych trzech kolumn rozszerzenie układa istniejące sekcje w nowy, responsywny pulpit: podpięcia i zajęcia studenta w głównej części, plany tygodniowe poniżej, a informacje o koncie, preferencje, katalog i plany w panelu bocznym.
2. **Koniec nakładania nagłówka.** Nagłówek pulpitu, ankiety i właściwa zawartość mają oddzielne obszary i odstępy. Nagłówek nie jest już wstawiany jako element nakładający się na stare kolumny.
3. **Czytelne podglądy tygodnia.** Miniaturowe siatki są odczytywane z istniejących elementów `timetable-day` i `timetable-entry`, a następnie przedstawiane jako lista dni z nazwami zajęć i przedziałami godzin. Dane pochodzą z planu USOS — rozszerzenie nie tworzy własnych terminów.
4. **Interakcja z oryginalnym planem.** Kliknięcie zajęć w nowym podglądzie próbuje uruchomić odpowiadający mu oryginalny element USOS. Pełny plan nadal pozostaje dostępny przez oryginalne odnośniki.
5. **Bezpieczne przenoszenie istniejących kart.** Moduł przenosi oryginalne węzły DOM, a nie kopiuje treści, dzięki czemu zachowuje formularze, linki i podpięte zdarzenia. Wyłączenie modułu przywraca elementy do pierwotnych rodziców i kolejności.
6. **Naprawa pustych kolumn.** Po przeniesieniu kart puste wrappery starego układu są ukrywane. Ich zawartość nie jest usuwana, a przy wyłączeniu pulpitu przywracany jest oryginalny układ.
7. **Responsywność.** Szeroki ekran otrzymuje układ główny + panel boczny; na średnich ekranach sekcje przechodzą do jednej głównej kolumny, a na małych podglądy tygodniowe zmniejszają liczbę kolumn.

## Instalacja lub aktualizacja w Operze GX

1. Rozpakuj archiwum ZIP do nowego folderu.
2. Otwórz `opera://extensions`.
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Odśwież kartę USOS UŚ.

Przy aktualizacji użyj nowego folderu i wyłącz lub usuń poprzednią kopię, aby nie uruchamiać dwóch wersji jednocześnie.

## Moduł pulpitu — działanie i ograniczenia

- Aktywuje się wyłącznie wtedy, gdy na stronie istnieje element `.local-home-table` i nie jest to profil pracownika.
- Rozpoznaje sekcje po nagłówkach dostarczonych przez USOS UŚ. Oryginalne karty są przenoszone do nowego układu; nie są klonowane ani zastępowane sztuczną treścią.
- Mini-plany są przebudowywane tylko wtedy, gdy rozszerzenie potrafi odczytać z nich prawdziwe wpisy `timetable-entry`. Jeśli struktura konkretnego podglądu jest inna i ekstrakcja się nie powiedzie, oryginalna miniatura pozostaje widoczna zamiast pustego/udawanego planu.
- Godziny są pobierane z danych wydarzenia, slotu czasu lub wartości siatki. Jeżeli USOS nie udostępnia pełnego przedziału, podgląd pokaże opis „Godzina według planu”, a nie wymyśloną godzinę.
- Po kliknięciu pozycji w nowym podglądzie rozszerzenie wywołuje kliknięcie odpowiadającego oryginalnego elementu. Działanie tego mechanizmu zależy od tego, czy dany mini-plan udostępnia standardowe zdarzenia kliknięcia.
- Wyłączenie modułu przywraca oryginalne węzły DOM, style widoczności mini-planów i układ strony.
- Moduł obserwuje dynamiczne zmiany DOM, ponieważ USOS może uzupełniać fragmenty pulpitu po pierwszym wyrenderowaniu.

## Prywatność i uprawnienia

Rozszerzenie korzysta z uprawnienia `storage` do zapamiętywania przełączników. Moduł pulpitu działa lokalnie w przeglądarce. Nie wysyła danych do zewnętrznych usług i nie modyfikuje danych na serwerze uczelni.

## Testowanie

Kod sprawdzono pod kątem składni JavaScript, poprawności manifestu i integralności archiwum ZIP. Nie można go przetestować w cudzej zalogowanej sesji USOS. Po instalacji warto sprawdzić: czy wszystkie karty zostały przeniesione, czy ankieta nadal działa, czy podglądy tygodnia pokazują wszystkie dni i zajęcia oraz czy kliknięcie pozycji planu otwiera oryginalne szczegóły. Warto też wyłączyć i ponownie włączyć przełącznik pulpitu, aby zweryfikować przywracanie oryginalnego układu.

---

## Historia projektu

### 0.6.0 — pierwszy pulpit studenta
- Dodano pierwszą wersję nagłówka „Pulpit studenta” i style kart.
- Zachowano oryginalny układ kolumn; ta wersja ujawniła, że same style nie rozwiązują problemu kompozycji pulpitu.

### 0.5.1 — dopracowanie profili pracowników
- Poszerzono kontener profilu, poprawiono puste przestrzenie i czytelność listy przedmiotów.

### 0.5.0 — profile pracowników
- Dodano responsywny wygląd profili, karty danych kontaktowych i prezentację stopni oraz tytułów.

### 0.4.3 — pobieranie tytułów w tle
- Dodano wstępne pobieranie oficjalnych profili prowadzących i cache stopni naukowych.

### 0.4.2 — poprawa odczytu stopni
- Dodano rozpoznawanie pola „Stopnie i tytuły” z profili UŚ.

### 0.4.0–0.4.1 — okno szczegółów i diagnostyka
- Ulepszono okno informacji o zajęciach oraz dodano diagnostykę odczytu profili prowadzących.

### 0.3.0 — pełne godziny i szczegóły zajęć
- Dodano przedziały godzin i nowy wygląd okna szczegółów.

### 0.2.0–0.2.1 — przebudowa planu zajęć
- Poszerzono i wyśrodkowano kalendarz, poprawiono układ siatki.

### 0.1.0 — fundamenty
- Pierwsze rozszerzenie, naprawa błędnego HTML w planie i podstawowe style.
