## Zmiany w 1.2.10

- Ukrywam numer telefonu renderowany przez USOS w elemencie `.local-unvisible-notice` jako `[UKRYTO]`, pozostawiając ikonę kłódki i jej kontener bez zmian.
- Ta konkretna osłona działa, gdy rozszerzenie jest włączone, niezależnie od opcjonalnego przełącznika anonimizacji pozostałych danych.
- Obsługuję również treści doładowywane dynamicznie i przywracam oryginalny numer po wyłączeniu rozszerzenia.

## Zmiany w 1.2.3

- Ukrywam nazwisko pracownika w wybranym wpisie lewego menu `menu-left`, bez uzależniania działania od parametrów URL.
- Rozszerzam wykrywanie wpisu menu nawigacyjnego o warianty w Shadow DOM i light DOM.
- Oznaczam wygenerowany mini-plan pracownika jako obszar wyłączony z anonimizacji.
- Rozpoznawanie obszaru wyłączonego uwzględnia granice Shadow DOM oraz jego hosty.
- Pomijam elementy agendy podczas wykrywania etykiet, nazwisk i atrybutów, aby zachować nazwy dni, godziny, przedmioty i typy zajęć, takie jak „Ćwiczenia”.

## Zmiany w 1.2.2

- Rozszerzono anonimizację paska zalogowanego użytkownika o atrybut `logged-user` komponentu `cas-bar` i jego widoczną wartość w otwartym Shadow DOM.
- Dodano maskowanie zaznaczonego nazwiska pracownika w lewym menu profilu.
- Wyłączono szerokie maskowanie tekstu w wygenerowanych kafelkach mini-planu pracownika, aby zachować nazwy zajęć i ich czytelność.
- Pozostawiono ochronę nazwisk prowadzących w pozostałych szczegółach planu.

## Zmiany w 1.2.1

- Poprawiono anonimizację nazwy zalogowanego użytkownika w pasku USOS, również gdy etykieta i wartość są osobnymi elementami w otwartym Shadow DOM.
- Dodano rozpoznawanie pól zapisanych jako para etykieta/wartość, w tym wierszy listy z elementami `marker` i `b` — dzięki temu ukrywany jest numer albumu.
- Zawężono wykrywanie nazwisk do rozpoznanych pól osób, linków do katalogu osób, nazwisk przy tytułach naukowych i jawnych kolumn tabel.
- Usunięto zbyt ogólne dopasowania, które zasłaniały zwykłe nagłówki, nazwy przedmiotów i fragmenty słów (np. „intelektualnej”).
- Zachowano neutralne komunikaty takie jak „brak danych” oraz teksty przycisków „Wyślij wiadomość”; numer telefonu jest ukrywany bez usuwania neutralnej etykiety akcji.
- Dodano testy regresji dla zalogowanego użytkownika, numeru albumu, e-maila, PESEL-u, telefonu, nazwiska prowadzącego, dynamicznej zawartości i przywracania tekstu.

## Zmiany w 1.2.0

- Dodano opcjonalną, domyślnie wyłączoną anonimizację rozpoznanych danych osobowych i kontaktowych.
- Ukrywane są m.in. imiona i nazwiska, numery albumów, PESEL, e-maile, telefony, adresy, daty urodzenia i identyfikatory.
- Rozmywane są rozpoznane zdjęcia profilowe; anonimizacja obejmuje również dynamiczne treści oraz dostępne otwarte Shadow DOM.
- Tryb jest wizualną osłoną do nagrań i zrzutów ekranu, a nie usuwaniem danych z USOS lub narzędzi deweloperskich.

## Zmiany w 1.1.4
- Naprawiono wyświetlanie dni tygodnia w mini-planach na pulpicie.
- Dni są rozpoznawane na podstawie jawnych atrybutów lub daty; bez nich stosowana jest kolejność kolumn poniedziałek–niedziela.
- Usunięto niebezpieczne dopasowywanie skrótów w całym tekście komponentu, które powodowało wyświetlanie „Piątek” przy każdej kolumnie.

## Zmiany w 1.1.3

- Poprawiono agendę mini-planu na profilach pracowników: prawidłowe dni tygodnia, ukrycie natywnej miniatury bez pozostawiania pustego/rozjechanego kontenera oraz link do pełnego planu.

# USOS Modernizer UŚ

**USOS Modernizer UŚ** to moje rozszerzenie przeglądarki rozwijane dla USOSweb Uniwersytetu Śląskiego. Jego celem jest ujednolicenie interfejsu, poprawa czytelności informacji i wygodniejszy dostęp do najczęściej używanych funkcji systemu.

Rozszerzenie działa na stronie [usosweb.us.edu.pl](https://usosweb.us.edu.pl/). Nie zastępuje USOSweb ani nie zmienia danych na serwerach uczelni. Zachowuję oryginalne formularze, odnośniki i mechanizmy systemu — operacje takie jak zapisanie na zajęcia, wypisanie z grupy czy wysłanie wiadomości nadal wymagają działania użytkownika.

## Tryb prywatności

W panelu rozszerzenia dostępna jest opcjonalna **Anonimizacja danych wrażliwych** (domyślnie wyłączona). Po włączeniu ukrywa dane w rozpoznanych polach osobowych, w tym nazwiska i imiona, numery albumów i dokumentów, PESEL, adresy e-mail, telefony oraz wybrane dane kontaktowe. Rozpoznawanie jest oparte na kontekście pól, a nie na maskowaniu dowolnych wielowyrazowych fraz. Rozmywa również rozpoznane zdjęcia profilowe. Niezależnie od tego przełącznika, po włączeniu rozszerzenia ukrywam numer telefonu z elementu USOS `.local-unvisible-notice`, zachowując ikonę kłódki. Tryb obejmuje główny dokument strony oraz dostępne otwarte Shadow DOM i ramki same-origin, a po wyłączeniu przywraca pierwotną zawartość.

To wizualna osłona do prezentacji i zrzutów ekranu, a nie mechanizm bezpieczeństwa: dane źródłowe nadal są przesyłane i przechowywane przez USOS i mogą pozostać dostępne w narzędziach deweloperskich, pamięci strony lub niedostępnych/obcych ramkach. Przed publikacją materiału należy sprawdzić cały zrzut lub nagranie.

## Funkcje

- **Ujednolicony interfejs** — odświeżony nagłówek, nawigacja główna i boczna, formularze, przyciski, tabele, zakładki, listy wyników, menu rozwijane, komunikaty i podstawowe elementy pozostałych widoków USOS UŚ.
- **Plan zajęć** — czytelniejszy kalendarz, pełne przedziały godzin, poprawki błędnie wyświetlanego HTML oraz odświeżone okno szczegółów.
- **Tytuły naukowe prowadzących** — odczytywanie stopni i tytułów z oficjalnych profili pracowników UŚ.
- **Profile pracowników** — uporządkowany układ profilu, danych kontaktowych i list przedmiotów.
- **Pulpit studenta** — przebudowany układ najważniejszych informacji, podglądów planu, ankiet, podpięć i skrótów.
- **Oceny końcowe** — czytelniejsze zestawienie przedmiotów, liczniki, wyszukiwarka, filtry statusów oraz sekcja dodatkowych informacji.
- **Rejestracje** — odświeżony wygląd widoków rejestracji, czytelniejsze tabele, lokalne wyszukiwanie pozycji, filtrowanie statusów i uporządkowane komunikaty informacyjne.
- **USOSmail** — odświeżony formularz tworzenia wiadomości, sekcja odbiorców, edytor treści, przyciski wysyłania i zapisywania oraz wyszukiwarka w historii wysłanych wiadomości.
- **Podstrony studenckie i administracyjne** — dopracowane widoki grup zajęciowych, podpięć, zaliczeń etapów, sprawdzianów, podań, decyzji i wyników wyszukiwania w katalogu.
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

Moduł podstron studenckich zmienia prezentację rozpoznanych sekcji, tabel i list. Nie przenosi danych pomiędzy etapami studiów, nie zmienia przypisań przedmiotów i nie wykonuje operacji na zapisach.

## Prywatność

Rozszerzenie działa lokalnie w przeglądarce. Korzysta z uprawnienia `storage` do zapamiętywania ustawień. Nie wysyła danych studenta do zewnętrznych usług. Pobieranie informacji o stopniach prowadzących odbywa się z oficjalnych stron USOSweb UŚ, w ramach bieżącej sesji użytkownika.

## Zakres działania

Projekt jest przygotowany dla instalacji USOSweb Uniwersytetu Śląskiego. Poszczególne widoki mogą różnić się zależnie od uprawnień konta, programu studiów, semestru, rodzaju rejestracji i danych udostępnianych przez USOS.

## Historia wydań

### 1.2.2 — dalsze poprawki anonimizacji

- Ukrywam nazwę zalogowanego konta z paska `cas-bar`, także gdy jest przekazywana przez atrybut komponentu.
- Maskuję nazwisko pracownika w dynamicznie zaznaczonym wpisie menu bocznego na profilu.
- Zachowuję nazwy zajęć i kafelki wygenerowanej agendy mini-planu; ogólne maskowanie nie obejmuje już tego komponentu.

### 1.2.1 — precyzyjniejsza anonimizacja

- Ukrywam nazwę zalogowanego użytkownika oraz numer albumu również wtedy, gdy etykiety i wartości są rozdzielone w strukturze DOM.
- Zawężam maskowanie nazwisk i identyfikatorów do rozpoznanych pól, aby nie zasłaniać zwykłych nagłówków i nazw przedmiotów.
- Pozostawiam widoczne neutralne komunikaty, takie jak „brak danych”, i teksty działań, np. „Wyślij wiadomość”.


### 1.1.3 — poprawki mini-planu na profilach pracowników

- Naprawiam etykiety dni tygodnia, które wcześniej mogły być błędnie rozpoznawane jako piątek.
- Ukrywam natywną miniaturę wraz z jej linkiem-opakowaniem, aby nie dublowała agendy i nie rozpychała panelu.
- Dodaję w agendzie osobny odnośnik do pełnego planu pracownika.
- Gdy podgląd USOS nie udostępnia nazwy przedmiotu, pokazuję rozpoznany typ zajęć zamiast ogólnego napisu „Zajęcia”.
- Po wyłączeniu modernizacji przywracam oryginalną miniaturę i jej wcześniejszy styl.

### 1.1.1 — blokada przełączania formatów planu zajęć

- Ukrywam natywny przełącznik „Pokaż plan w formacie” na stronie pełnego planu, gdy aktywne jest odświeżenie planu zajęć.
- Zapobiegam przełączeniu na nieobsługiwane warianty HTML i obrazkowy, które mogą wyświetlać surowy kod zamiast kalendarza.
- Przy wyłączeniu odświeżenia planu przywracam oryginalny przełącznik USOS.
- Nie zmieniam danych zajęć, nawigacji tygodniowej ani pozostałych funkcji planu.

### 1.1.0 — identyfikacja wizualna rozszerzenia

- Dodaję własną ikonę USOS Modernizer UŚ widoczną w menedżerze rozszerzeń przeglądarki.
- Dodaję ikonę przycisku rozszerzenia na pasku narzędzi.
- Przygotowuję warianty PNG w rozmiarach 16, 32, 48 i 128 px.
- Nie zmieniam działania modułów, ustawień ani sposobu przetwarzania danych w USOS.


### 1.0.11 — formularze podań i widoki decyzji

- Rozpoznaję listy, szczegóły i formularze związane z podaniami oraz decyzjami dziekanatu.
- Ujednolicam tabele spraw, historię wpisów i sekcje szczegółowe z ciemnym interfejsem rozszerzenia.
- Poprawiam czytelność pól formularzy, etykiet, komunikatów i pustych stanów.
- Wyróżniam rozpoznane statusy spraw, zachowując ich oryginalną treść.
- Zachowuję natywne pola, walidację, odnośniki i działania USOS — rozszerzenie nie składa, nie edytuje ani nie wycofuje podań.

### 1.0.10 — dopracowanie widoku sprawdzianów

- Dodaję rozpoznawanie widoku „Sprawdziany” na podstawie nagłówka strony lub dedykowanej ścieżki USOS.
- Ujednolicam tabele sprawdzianów, zadań i terminów z ciemnym motywem pozostałych podstron studenckich.
- Porządkuję prezentację formularzy wyszukiwania i filtrowania bez zmiany ich pól ani działania.
- Wyróżniam rozpoznane statusy wpisów, zachowując ich oryginalną treść.
- Nie zmieniam mechanizmów oceniania, zapisów, przesyłania prac ani komunikacji z USOS.

### 1.0.9 — poprawa szerokości szczegółów zaliczenia etapu

- Usuwam ograniczenia szerokości z całego łańcucha kontenerów widoku szczegółów zaliczenia etapu, a nie tylko z wewnętrznej karty.
- Rozciągam wymagania punktowe, przedmiotowe i podsumowanie na dostępną przestrzeń głównego panelu.
- Ustawiam maksymalną szerokość treści na 1500 px, aby zachować czytelność na dużych monitorach.
- Zachowuję responsywne zachowanie widoku na węższych ekranach.
- Nie zmieniam danych, formularzy, odnośników ani mechanizmów rozliczania etapów.

### 1.0.8 — dopracowanie podstron studenckich

- Dodaję dedykowane rozpoznawanie widoków „Moje zajęcia”, „Podpięcia”, „Zaliczenia etapów”, szczegółów zaliczenia etapu oraz wyników wyszukiwania katalogu.
- Porządkuję prezentację list grup zajęciowych, nadając wpisom czytelniejsze odstępy, obramowania i hierarchię informacji.
- Ujednolicam tabele podpięć, w tym komórki z polami wyboru, statusy, odnośniki do etapów i wiersze szczegółów.
- Poszerzam istniejący kontener szczegółów zaliczenia etapu, aby wymagania punktowe, przedmiotowe i podsumowanie lepiej wykorzystywały dostępną przestrzeń.
- Dopracowuję sekcję zapytania, komunikat informacyjny i tabelę wyników katalogu.
- Dodaję osobny przełącznik modułu podstron studenckich w panelu rozszerzenia.
- Zachowuję oryginalną kolejność elementów, treść danych, formularze i działania wykonywane przez USOS.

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
