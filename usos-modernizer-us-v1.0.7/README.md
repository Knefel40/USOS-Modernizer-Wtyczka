# USOS Modernizer UŚ

**USOS Modernizer UŚ** to moje rozszerzenie przeglądarki rozwijane dla USOSweb Uniwersytetu Śląskiego. Projektuję je tak, aby ujednolicić wygląd systemu, poprawić czytelność informacji i skrócić drogę do najczęściej używanych funkcji.

Rozszerzenie działa na stronie [usosweb.us.edu.pl](https://usosweb.us.edu.pl/). Nie zastępuje USOSweb ani nie zmienia danych na serwerach uczelni. Zachowuję oryginalne formularze, odnośniki i mechanizmy systemu — operacje takie jak zapisanie na zajęcia, wypisanie z grupy czy wysłanie wiadomości nadal wymagają działania użytkownika.

## Funkcje

- **Ujednolicony interfejs** — odświeżony nagłówek, nawigacja główna i boczna, formularze, przyciski, tabele, zakładki, listy wyników, menu rozwijane, komunikaty i podstawowe elementy pozostałych widoków USOS UŚ.
- **Plan zajęć** — czytelniejszy kalendarz, pełne przedziały godzin, poprawki błędnie wyświetlanego HTML oraz odświeżone okno szczegółów.
- **Tytuły naukowe prowadzących** — odczytywanie stopni i tytułów z oficjalnych profili pracowników UŚ.
- **Profile pracowników** — uporządkowany układ profilu, danych kontaktowych i list przedmiotów.
- **Pulpit studenta** — przebudowany układ najważniejszych informacji, podglądów planu, ankiet, podpięć i skrótów.
- **Oceny końcowe** — czytelniejsze zestawienie przedmiotów, liczniki, wyszukiwarka, filtry statusów oraz sekcja dodatkowych informacji.
- **Rejestracje** — odświeżony wygląd widoków rejestracji, czytelniejsze tabele, lokalne wyszukiwanie pozycji, filtrowanie statusów i uporządkowane komunikaty informacyjne.
- **USOSmail** — odświeżony formularz tworzenia wiadomości, sekcja odbiorców, edytor treści, przyciski wysyłania i zapisywania oraz wyszukiwarka w historii wysłanych wiadomości.
- **Ustawienia modułów** — możliwość niezależnego włączania i wyłączania poszczególnych usprawnień.

## Instalacja w Operze GX lub przeglądarce Chromium

1. Pobierz archiwum ZIP wybranego wydania i rozpakuj je do osobnego folderu.
2. Otwórz stronę rozszerzeń przeglądarki (`opera://extensions` w Operze GX lub `chrome://extensions` w Google Chrome).
3. Włącz **Tryb dewelopera**.
4. Wybierz **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Otwórz lub odśwież USOSweb Uniwersytetu Śląskiego.

Przy aktualizacji załaduj folder nowego wydania i wyłącz starszą kopię rozszerzenia, aby uniknąć jednoczesnego działania dwóch wersji.

## Ustawienia

Panel rozszerzenia pozwala niezależnie włączać i wyłączać globalny wygląd systemu oraz poszczególne moduły. Ustawienia są zapisywane lokalnie w pamięci przeglądarki.

Moduł rejestracji dodaje wyszukiwarkę i filtr do rozpoznanych tabel. Filtrowanie zmienia wyłącznie widoczność wierszy w bieżącym widoku — nie zmienia zapisów, koszyka ani danych przechowywanych przez USOS. Rozszerzenie nie potwierdza rejestracji i nie wykonuje operacji zapisu lub wypisu.

Moduł USOSmail zmienia wyłącznie prezentację formularzy i historii wysyłania. Nie wysyła wiadomości samodzielnie, nie dodaje odbiorców i nie zapisuje szkiców bez działania użytkownika. USOSmail służy do wysyłania wiadomości; odpowiedzi odbiorców trafiają na adres e-mail nadawcy.

## Prywatność

Rozszerzenie działa lokalnie w przeglądarce. Korzysta z uprawnienia `storage` do zapamiętywania ustawień. Nie wysyła danych studenta do zewnętrznych usług. Pobieranie informacji o stopniach prowadzących odbywa się z oficjalnych stron USOSweb UŚ, w ramach bieżącej sesji użytkownika.

## Zakres działania

Projekt jest przygotowany dla instalacji USOSweb Uniwersytetu Śląskiego. Poszczególne widoki mogą różnić się zależnie od uprawnień konta, programu studiów, semestru, rodzaju rejestracji i danych udostępnianych przez USOS.

## Historia wydań

### 1.0.7 — dopracowanie wspólnych widoków

- Ujednolicam wygląd zakładek, paneli wyników, list rozwijanych i podpowiedzi w katalogu oraz pozostałych widokach korzystających z Web Components.
- Dopracowuję czytelność komunikatów, statusów, list, szczegółów i paginacji na stronach grup zajęciowych, podpięć, zaliczeń etapów, decyzji i podań.
- Uzupełniam wspólne style formularzy, tabel i sekcji szczegółowych bez zmiany ich kolejności ani oryginalnej logiki.
- Dodaję lepsze zachowanie długich tabel na węższych ekranach oraz respektowanie ustawienia ograniczenia animacji.
- Rozszerzam obsługę otwartych Shadow DOM o listy wyników, menu kontekstowe, zakładki, okna dialogowe i elementy statusu.
- Zachowuję działające moduły pulpitu, planu, ocen, rejestracji, profili i USOSmail.

### 1.0.6 — poprawa podpowiedzi w wyszukiwarkach katalogu

- Styluję etykiety-podpowiedzi renderowane przez komponent `text-field` w jego własnym Shadow DOM.
- Rozpoznaję etykietę powiązaną z polem przez atrybut `for`, ponieważ widoczna podpowiedź USOS nie jest natywnym placeholderem elementu `input`.
- Nadaję etykietom czytelny kolor tekstu i ciemne tło zgodne z motywem całego interfejsu.
- Zachowuję dotychczasowe kolory tła i tekstu wpisywanego w polach oraz wygląd pozostałych modułów.
- Usuwam dodatkowe oznaczenia po wyłączeniu globalnego modułu.

### 1.0.5 — poprawa czytelności pól wyszukiwania

- Oznaczam natywne pola tekstowe, listy wyboru i obszary edycji we wszystkich dostępnych częściach dokumentu oraz otwartych Shadow DOM.
- Dodaję dedykowany arkusz stylów o wyższym priorytecie dla tekstu wpisywanego i podpowiedzi w polach formularzy.
- Utrzymuję arkusz nadpisujący na końcu odpowiedniego korzenia DOM, aby później dołączane style USOS nie przywracały ciemnego tekstu placeholderów.
- Ujednolicam tło, kolor tekstu, karetki i obramowania pól formularzy z ciemną paletą interfejsu.
- Usuwam znaczniki i arkusze wprowadzone przez moduł po jego wyłączeniu.

### 1.0.4 — kontrast podpowiedzi i pól formularzy

- Zwiększam kontrast tekstu podpowiedzi w polach wyszukiwania, w tym w katalogu osób, jednostek, przedmiotów i studiów.
- Ujednolicam kolor tekstu wpisywanego, kursora i natywnych kontrolek formularzy.
- Wymuszam czytelne kolory placeholderów z wyższym priorytetem, aby starsze style USOS-a nie nadpisywały ciemnego motywu.
- Dodaję te same reguły do otwartych Shadow DOM, zachowując zgodność z formularzami w Web Components.
- Nie zmieniam układu, kafelków, stopki ani wyglądu pulpitu studenta.

### 1.0.3 — kafelki kategorii i stopka w ciemnym motywie

- Przyciemniam kafelki indeksu w sekcjach „Dla studentów” i „Dla wszystkich”, poprawiając kontrast nagłówków, opisów i ikon.
- Rozszerzam wykrywanie jasnych powierzchni na niestandardowe elementy oraz hosty Web Components, także wewnątrz otwartych Shadow DOM.
- Obsługuję jasne tła nakładane przez pseudo-elementy `::before` i `::after`.
- Ujednolicam stopkę USOS UŚ oraz pasek praw autorskich z ciemną paletą całego interfejsu.
- Zachowuję oryginalne grafiki, linki, strukturę kafelków i działanie nawigacji.


### 1.0.2 — spójny ciemny motyw

- Ujednolicam jasne powierzchnie wykrywane w starszych widokach USOS i zastępuję je ciemnymi kartami z czytelnym tekstem.
- Przyciemniam tło pełnego kalendarza zajęć oraz jego kolumn, zachowując oryginalną siatkę i rozmieszczenie wydarzeń.
- Poprawiam kontrast formularza USOSmail, wierszy pól, kontrolek i obszaru edytora wiadomości.
- Dodaję obsługę dokumentu wewnątrz edytora iframe, gdy przeglądarka udostępnia jego zawartość w tej samej sesji.
- Ujednolicam wygląd jasnych kafelków, tabel i kontrolek w pozostałych regularnie używanych widokach.
- Zachowuję osobny wygląd pulpitu studenta, który pozostaje wzorcem kolorystycznym całego projektu.


### 1.0.1 — poprawki ciemnego motywu

- Dopracowuję kontrast tekstu i tła w górnej oraz bocznej nawigacji, także dla elementów renderowanych przez sloty Web Components.
- Przyciemniam pasek logowania i informacji o sesji nad nagłówkiem uczelni, zachowując oryginalny banner Uniwersytetu Śląskiego.
- Ujednolicam kolorystykę odnośników, stanów aktywnych i elementów menu w ciemnym motywie.
- Poprawiam zgodność karty ankiet na pulpicie studenta z ciemną paletą, usuwając jasną powierzchnię odziedziczoną ze starego widoku USOS.
- Wymuszam ciemną paletę natywnych kontrolek w głównych komponentach interfejsu.


### 1.0.0 — pierwsze stabilne wydanie

- Wprowadzam wspólny system wizualny dla całego USOSweb UŚ: typografię, kolory, formularze, tabele, przyciski, komunikaty i podstawowe elementy treści.
- Odświeżam nawigację główną i boczną, w tym hierarchię sekcji, podmenu, stany aktywne, interakcje i widoczność fokusu.
- Ujednolicam nagłówek uczelni, obszar treści i podstawowe zasady szerokości oraz odstępów.
- Dodaję niezależny przełącznik globalnego wyglądu w panelu rozszerzenia.
- Zachowuję odrębne moduły dla planu zajęć, profili pracowników, pulpitu studenta, ocen końcowych, rejestracji i USOSmail.
- Rozszerzam wspólne style na pozostałe regularnie używane widoki, takie jak podpięcia, zaliczenia etapów, listy, ustawienia i strony katalogowe.
- Porządkuję obsługę otwartych Shadow DOM, tak aby elementy nawigacji i powłoki USOS mogły być stylowane we własnych komponentach.
- Zachowuję możliwość wyłączenia globalnej warstwy wizualnej bez wyłączania pozostałych modułów.

### 0.9.1 — poprawka historii USOSmail

- Poprawiam rozpoznawanie rzeczywistych wierszy wiadomości w historii wysyłania.
- Pomijam wiersze nagłówków, komunikaty „brak elementów”, wiersze techniczne i puste odstępy.
- Koryguję licznik wyników wyszukiwania, aby odzwierciedlał wyłącznie wiadomości.
- Dodaję czytelny stan pustej historii i ukrywam nieprawidłowy licznik USOS „1..0 (spośród 0)”, gdy nie ma wiadomości.
- Aktualizuję synchronizację wierszy po dynamicznym odświeżeniu tabeli.

### 0.9.0 — USOSmail

- Dodaję nowy wygląd formularza tworzenia wiadomości, pól nadawcy i odbiorców, tematu oraz edytora treści.
- Porządkuję przyciski dodawania odbiorców, załączania plików, zapisywania szkiców i wysyłania wiadomości.
- Odświeżam wygląd okna wyboru odbiorców, w tym zakładek odbiorców indywidualnych i grup.
- Dodaję lokalne wyszukiwanie w rozpoznanych tabelach historii wysyłania.
- Ujednolicam wygląd komunikatów i informacji związanych z USOSmail.
- Dodaję niezależny przełącznik modułu USOSmail w panelu rozszerzenia.
- Nie ingeruję w oryginalne operacje wysyłania, zapisywania szkiców ani zarządzania odbiorcami.


### 0.8.2 — stabilizacja sekcji informacyjnej rejestracji

- Zapewniam jeden wspólny kontener „Informacje i objaśnienia” na widoku rejestracji.
- Stabilizuję wykrywanie głównego obszaru strony, aby zmiany w zawartości nie powodowały tworzenia kolejnych kontenerów.
- Dodaję zabezpieczenie przed ponownym przenoszeniem już obsłużonych komunikatów.
- Wykrywam i ukrywam duplikaty komunikatów ponownie renderowanych przez USOS.
- Przywracam oryginalną widoczność i położenie elementów po wyłączeniu modułu.
- Nadaję identyfikatory polom wyszukiwania i filtrowania dodawanym przez rozszerzenie.

### 0.8.1 — porządkowanie komunikatów rejestracji

- Przenoszę objaśnienia, ostrzeżenia i komunikaty informacyjne na dół widoków kalendarza rejestracji, koszyka, list przedmiotów i szczegółów rejestracji.
- Zachowuję przy formularzach i tabelach kontrolki potrzebne do wyszukiwania, filtrowania oraz obsługi rejestracji.
- Przenoszę oryginalne elementy DOM, dzięki czemu zachowuję ich treść, odnośniki i zachowanie.
- Dodaję wspólną sekcję „Informacje i objaśnienia” na końcu odpowiedniej strony.

### 0.8.0 — rejestracje

- Dodano osobny moduł odświeżający widoki rejestracji na przedmioty i egzaminy.
- Dodano wyszukiwarkę pozycji w rozpoznanych tabelach rejestracji.
- Dodano filtrowanie wierszy według statusów, które można jednoznacznie odczytać z treści USOS.
- Uporządkowano wygląd tabel, nagłówków, formularzy i przycisków.
- Dodano niezależny przełącznik modułu rejestracji w panelu rozszerzenia.
- Zachowano oryginalne formularze i mechanizmy zapisu; rozszerzenie nie wykonuje samodzielnie operacji rejestracyjnych.

### 0.7.3 — poprawka sekcji informacyjnej ocen

- Poprawiono wykrywanie oryginalnego komponentu `info-box` na stronie ocen końcowych.
- Przenoszony jest cały komponent, a nie fragment jego zawartości wewnątrz Shadow DOM.
- Oryginalny węzeł i jego zawartość pozostają zachowane; sekcja informacyjna znajduje się pod tabelą ocen.

### 0.7.2 — sekcja dodatkowych informacji

- Dodano dolną sekcję na objaśnienia i dokumenty związane z przebiegiem studiów.
- Uporządkowano obsługę oryginalnego komunikatu USOS i przycisku pobierania karty przebiegu studiów.

### 0.7.1 — układ ocen i lektoraty

- Przeniesiono przegląd ocen nad tabelę, a informacje dodatkowe pod zestawienie.
- Poprawiono rozpoznawanie kodów przedmiotów zawierających polskie znaki, w tym lektoratów.

### 0.7.0 — oceny końcowe

- Dodano przegląd ocen końcowych, statystyki, wyszukiwarkę i filtrowanie według statusu.

### 0.6.0–0.6.2 — pulpit studenta

- Przebudowano układ strony „Na skróty”.
- Dodano czytelne podglądy aktualnego i następnego tygodnia oraz uporządkowano sekcje informacji, ankiet, podpięć i zajęć.

### 0.5.0–0.5.1 — profile pracowników

- Odświeżono układ profili, kart danych kontaktowych i informacji o pracownikach.
- Poprawiono szerokość i rozmieszczenie głównych sekcji profilu.

### 0.4.0–0.4.3 — szczegóły zajęć i tytuły prowadzących

- Przebudowano okno szczegółów zajęć.
- Dodano odczytywanie stopni i tytułów z oficjalnych profili pracowników oraz przygotowywanie tych danych z wyprzedzeniem.

### 0.3.0 — przedziały godzin

- Dodano pełne przedziały godzin na kartach zajęć i odświeżono okno szczegółów.

### 0.2.0–0.2.1 — przebudowa planu zajęć

- Poszerzono i wyśrodkowano kalendarz oraz poprawiono układ siatki.

### 0.1.0 — pierwsze wydanie

- Dodano podstawową strukturę rozszerzenia, lokalne poprawki HTML i pierwsze usprawnienia wyglądu planu zajęć.
