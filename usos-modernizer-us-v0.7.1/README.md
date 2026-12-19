# USOS Modernizer UŚ — wersja 0.7.1

Rozszerzenie przeglądarki przygotowane wyłącznie dla USOSweb Uniwersytetu Śląskiego:

- https://usosweb.us.edu.pl/

## Nowości w 0.7.1 — układ ocen i rozpoznawanie lektoratów

1. **Przegląd ocen na pierwszym miejscu.** Panel statystyk, wyszukiwarka i filtry są bezpośrednio nad tabelą ocen. Oryginalna tabela informacyjna oraz przycisk pobierania karty przebiegu studiów zostały przeniesione pod zestawienie do osobnej sekcji „Dodatkowe informacje”.
2. **Poprawione rozpoznawanie lektoratów.** Kody przedmiotów zawierające polskie litery (np. `JŁ`) są obsługiwane. Wiersze z oznaczeniem `Lekt:` są rozpoznawane jako przedmioty i otrzymują taki sam styl oraz status jak pozostałe wiersze.
3. **Zachowanie oryginalnych elementów.** Informacja USOS i przycisk pobierania nie są klonowane. Moduł przenosi oryginalne węzły DOM, zachowując ich atrybuty i obsługę zdarzeń, a przy wyłączeniu modułu przywraca je do pierwotnych miejsc.

## Nowości w 0.7.0 — oceny końcowe

Pierwsza wersja modułu ocen została dopasowana do widoku „Oceny końcowe z przedmiotów” pokazanego na USOSweb UŚ.

1. **Nowa prezentacja zestawienia.** Tabela przedmiotów jest czytelniej rozdzielona na wiersze, a semestry mają odrębne nagłówki.
2. **Licznik przedmiotów i statusów.** Moduł zlicza liczbę rozpoznanych przedmiotów, pozycje z wystawioną oceną oraz pozycje częściowo ocenione i oczekujące na wpis.
3. **Wyszukiwarka.** Można filtrować przedmioty po nazwie lub kodzie.
4. **Filtr statusów.** Dostępne są widoki wszystkich przedmiotów, oczekujących na wpis, częściowo ocenionych, z wystawioną oceną oraz o nieustalonym statusie.
5. **Statusy bez zgadywania.** „Oczekuje na wpis” jest wyświetlane tylko wtedy, gdy komórka oceny zawiera informację o braku ocen. Wartość oceny jest rozpoznawana wyłącznie w kolumnie ocen, aby nie pomylić numerów kodów przedmiotów z ocenami. Jeżeli tylko część składowych ma wpisaną ocenę, wiersz otrzymuje status „Częściowo wystawiono”.
6. **Oryginalne szczegóły pozostają dostępne.** Linki „szczegóły” i przycisk pobrania karty przebiegu studiów nie są zastępowane ani klonowane.
7. **Zakres modułu.** Jest to moduł ocen końcowych. Nie tworzy dziennika ocen cząstkowych, średniej ani statusów zaliczenia, których widok USOS nie udostępnia.

## Instalacja lub aktualizacja w Operze GX

1. Rozpakuj archiwum ZIP do nowego folderu.
2. Otwórz `opera://extensions`.
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Odśwież kartę USOS UŚ.

Przy aktualizacji użyj nowego folderu i wyłącz lub usuń poprzednią kopię, aby nie uruchamiać dwóch wersji jednocześnie.

## Moduł ocen końcowych — działanie i ograniczenia

- Moduł aktywuje się na stronie, której treść zawiera nagłówek „Oceny końcowe z przedmiotów”.
- Szuka tabeli zawierającej wiersze przedmiotów, informację o ocenach i odnośniki do szczegółów.
- Status „Oczekuje na wpis” wynika z tekstu „brak ocen” / „brak oceny” w komórce ocen. Wystawiona ocena jest rozpoznawana na podstawie wartości w tej samej komórce.
- Jeżeli format komórki nie pasuje do rozpoznawanych wartości, status jest oznaczany jako „Nieustalony status”; rozszerzenie nie dopowiada danych.
- Wyszukiwarka i filtr ukrywają tylko wiersze prezentacyjne atrybutem CSS. Nie usuwają ich i nie zmieniają danych USOS.
- Linki „szczegóły” zachowują oryginalne adresy i obsługę kliknięć.
- Wyłączenie modułu usuwa dodany panel sterowania, statusy i klasy oraz przywraca widoczność wszystkich wierszy.
- Moduł obserwuje dynamiczne zmiany DOM i reaguje na nawigację bez pełnego przeładowania strony.

## Pozostałe moduły

- Plan zajęć: naprawa błędnego HTML, szerszy kalendarz, pełne przedziały godzin, przebudowane okno szczegółów i odczytywanie tytułów naukowych z profili UŚ.
- Profile pracowników: poprawiony układ profilu, dane kontaktowe i czytelniejsza lista przedmiotów.
- Pulpit studenta: nowy układ, ankiety, zajęcia, podglądy tygodnia i skróty do sekcji USOS.

## Prywatność i uprawnienia

Rozszerzenie korzysta z uprawnienia `storage` do zapamiętywania przełączników. Moduł ocen działa lokalnie w przeglądarce. Nie wysyła danych do zewnętrznych usług i nie modyfikuje danych na serwerze uczelni.

## Testowanie

Przeprowadzono kontrolę składni JavaScript, manifestu, parsowania CSS, wzorców rozpoznawania kodów z polskimi znakami i integralności archiwum ZIP. Zmianę kolejności sekcji oraz przywracanie oryginalnych węzłów należy potwierdzić na żywej sesji USOS UŚ; ta wersja nie była jeszcze testowana na zalogowanej stronie uczelni. Po instalacji warto sprawdzić wyszukiwanie, filtrowanie, liczniki, linki „szczegóły” oraz zachowanie grup semestrów.

---

## Historia projektu

### 0.7.1 — poprawka widoku ocen
- Przeniesiono przegląd ocen nad tabelę, a notę informacyjną i pobieranie karty przebiegu studiów pod zestawienie.
- Poprawiono rozpoznawanie lektoratów i kodów przedmiotów zawierających polskie litery.

### 0.7.0 — oceny końcowe
- Dodano nową prezentację tabeli ocen końcowych, liczniki statusów, wyszukiwarkę i filtry.

### 0.6.2 — dopracowanie pulpitu studenta
- Włączenie ankiet do nowego pulpitu, poprawa kolejności sekcji i dopasowywanie nazw mini-planu na podstawie kodów przedmiotów.

### 0.6.1 — gruntowna przebudowa pulpitu
- Nowy układ pulpitu, podglądy tygodnia, przenoszenie oryginalnych kart DOM i zachowanie formularzy oraz zdarzeń.

### 0.6.0 — pierwszy pulpit studenta
- Pierwsza wersja nagłówka i stylów kart.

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
