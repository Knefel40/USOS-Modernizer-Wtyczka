# USOS Modernizer UŚ — wersja 0.6.2

Rozszerzenie przeglądarki przygotowane wyłącznie dla USOSweb Uniwersytetu Śląskiego:

- https://usosweb.us.edu.pl/

## Nowości w 0.6.2 — dopracowanie pulpitu studenta

1. **Ankiety w pulpicie.** Rozszerzenie szuka sekcji ankiet również wtedy, gdy USOS umieszcza ją poza głównym kontenerem `.local-home-table`. Jeżeli znajdzie bezpieczny, odrębny wrapper, przenosi oryginalną kartę do górnego obszaru pulpitu.
2. **Plan bieżącego tygodnia wyżej.** Podgląd aktualnego tygodnia znajduje się teraz przed długą listą wszystkich zajęć. Następny tydzień jest prezentowany poniżej zestawienia podpięć i zajęć studenta.
3. **Pełne nazwy zajęć w mini-planach.** Krótkie oznaczenia takie jak `W`, `C` lub `Lekt` nie są już traktowane jako nazwa przedmiotu. Rozszerzenie próbuje dopasować wydarzenie do kodu przedmiotu z sekcji „Zajęcia studenta”, a następnie wyświetla pełną nazwę.
4. **Czytelne typy zajęć.** Skróty rodzaju zajęć są rozwijane do nazw „Wykład”, „Ćwiczenia”, „Lektorat”, „Seminarium” lub „Laboratorium” i prezentowane jako osobne oznaczenie.
5. **Lepsze wykrywanie kart USOS.** Algorytm szuka pełnego wrappera sekcji, aby nie przenosić samego wiersza nagłówka i nie zostawiać zawartości karty w starym miejscu.
6. **Przywracanie oryginalnego układu.** Nadal przenoszone są oryginalne węzły DOM, a nie ich kopie. Wyłączenie modułu przywraca elementy do pierwotnych rodziców i kolejności.

## Instalacja lub aktualizacja w Operze GX

1. Rozpakuj archiwum ZIP do nowego folderu.
2. Otwórz `opera://extensions`.
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Odśwież kartę USOS UŚ.

Przy aktualizacji użyj nowego folderu i wyłącz lub usuń poprzednią kopię, aby nie uruchamiać dwóch wersji jednocześnie.

## Moduł pulpitu — działanie i ograniczenia

- Aktywuje się wyłącznie wtedy, gdy na stronie istnieje element `.local-home-table` i nie jest to profil pracownika.
- Rozpoznaje sekcje po nagłówkach dostarczonych przez USOS UŚ. Dodatkowo próbuje zlokalizować sekcję ankiet poza głównym kontenerem.
- Oryginalne karty są przenoszone do nowego układu; nie są klonowane ani zastępowane sztuczną treścią.
- Mini-plany są przebudowywane tylko wtedy, gdy rozszerzenie potrafi odczytać z nich prawdziwe wpisy `timetable-entry`.
- Nazwa przedmiotu jest ustalana z atrybutu wpisu, jego slotów informacyjnych lub przez dopasowanie kodu przedmiotu z listy „Zajęcia studenta”. Jeśli nie uda się znaleźć pełnej nazwy, rozszerzenie pokazuje rozwinięty typ zajęć lub ogólną etykietę „Zajęcia”, zamiast zgadywać nazwę przedmiotu.
- Godziny są pobierane z danych wydarzenia, slotu czasu lub wartości siatki. Jeżeli USOS nie udostępnia pełnego przedziału, podgląd pokazuje opis „Godzina według planu”, a nie wymyśloną godzinę.
- Po kliknięciu pozycji w nowym podglądzie rozszerzenie wywołuje kliknięcie odpowiadającego oryginalnego elementu. Działanie zależy od tego, czy dany mini-plan udostępnia standardowe zdarzenia kliknięcia.
- Wyłączenie modułu przywraca oryginalne węzły DOM, style widoczności mini-planów i układ strony.
- Moduł obserwuje dynamiczne zmiany DOM, ponieważ USOS może uzupełniać fragmenty pulpitu po pierwszym wyrenderowaniu.

## Prywatność i uprawnienia

Rozszerzenie korzysta z uprawnienia `storage` do zapamiętywania przełączników. Moduł pulpitu działa lokalnie w przeglądarce. Nie wysyła danych do zewnętrznych usług i nie modyfikuje danych na serwerze uczelni.

## Testowanie

Wersję 0.6.2 sprawdzono na lokalnym, odtworzonym DOM odpowiadającym strukturze obserwowanej na USOS UŚ. Test potwierdził: wykrycie i przeniesienie ankiety, dopasowanie nazw kursów po kodach, rozwinięcie typów zajęć, prawidłowe ustawienie kolejności sekcji oraz przywrócenie oryginalnych elementów po wyłączeniu modułu. Przeprowadzono także kontrolę składni JavaScript, manifestu, parsowania CSS i integralności archiwum ZIP.

Test lokalny nie zastępuje testu na żywej sesji USOS. Po instalacji warto sprawdzić szczególnie: czy karta ankiet znalazła się w pulpicie, czy nazwy w mini-planach są pełne, czy kliknięcie wpisu nadal otwiera szczegóły USOS i czy wyłączenie modułu przywraca stary układ.

---

## Historia projektu

### 0.6.2 — dopracowanie pulpitu studenta
- Włączenie ankiet do nowego pulpitu, poprawa kolejności sekcji i dopasowywanie nazw mini-planu na podstawie kodów przedmiotów.

### 0.6.1 — gruntowna przebudowa pulpitu
- Nowy układ pulpitu, podglądy tygodnia, przenoszenie oryginalnych kart DOM i zachowanie formularzy oraz zdarzeń.

### 0.6.0 — pierwszy pulpit studenta
- Pierwsza wersja nagłówka i stylów kart; ta wersja ujawniła, że same style nie rozwiązują kompozycji pulpitu.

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
