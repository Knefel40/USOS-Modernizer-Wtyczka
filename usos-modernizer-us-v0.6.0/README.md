# USOS Modernizer UŚ — wersja 0.6.0

Rozszerzenie przeglądarki przygotowane wyłącznie dla USOSweb Uniwersytetu Śląskiego:

- https://usosweb.us.edu.pl/

## Nowości w 0.6.0 — pulpit studenta

1. **Nowy nagłówek pulpitu.** Na stronie „Na skróty – mój USOSweb” pojawia się spójny nagłówek „Pulpit studenta”.
2. **Odświeżone karty sekcji.** Moduł rozpoznaje istniejące sekcje USOS na podstawie ich nagłówków: ankiety, podpięcia, zajęcia studenta, informacje o użytkowniku, preferencje, katalog i plany. Zmienia wyłącznie ich prezentację — treść, kolejność i oryginalne odnośniki pozostają po stronie USOS.
3. **Czytelniejszy wygląd.** Dodano wspólną typografię, tła, obramowania, odstępy, style odnośników i formularzy.
4. **Naprawa miniaturowych planów.** Podglądy planu na pulpicie nie dziedziczą już minimalnej szerokości 760 px przeznaczonej dla pełnego kalendarza. Powinno to zapobiegać nachodzeniu mini-kalendarzy na sąsiednie kolumny.
5. **Rozdzielenie pełnego planu od podglądów.** Miniaturowe kalendarze nie aktywują klasy strony pełnego planu i zachowują kompaktowy układ.
6. **Przełącznik w popupie.** Nowy pulpit można wyłączyć niezależnie od pozostałych modułów.
7. **Bez sztucznych danych.** Rozszerzenie nie generuje ocen, terminów, frekwencji ani informacji o koncie. Wyświetla wyłącznie to, co dostarcza oryginalny USOS.

## Instalacja lub aktualizacja w Operze GX

1. Rozpakuj archiwum ZIP do nowego folderu.
2. Otwórz `opera://extensions`.
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Odśwież kartę USOS UŚ.

Przy aktualizacji użyj nowego folderu i wyłącz lub usuń poprzednią kopię, aby nie uruchamiać dwóch wersji jednocześnie.

## Moduł pulpitu — zakres i ograniczenia

- Aktywuje się wyłącznie wtedy, gdy na stronie istnieje element `.local-home-table` i nie jest to profil pracownika.
- Dodaje nagłówek i atrybuty prezentacyjne do rozpoznanych sekcji.
- Nie przenosi sekcji pomiędzy kolumnami i nie zastępuje natywnych formularzy ani przycisków. Zachowuje oryginalny układ kolumn, aby nie ryzykować zmiany działania strony.
- Wykorzystuje otwarty Shadow DOM `main-panel` tylko do poszerzenia wewnętrznego kontenera pulpitu.
- Obserwuje dynamiczne zmiany DOM, aby ponownie zastosować style po odświeżeniu fragmentów strony.
- Wyłączenie przełącznika usuwa dodany nagłówek, klasy i atrybuty oraz reguły wstrzyknięte do Shadow DOM.

## Prywatność i uprawnienia

Rozszerzenie korzysta z uprawnienia `storage` do zapamiętywania przełączników. Moduł pulpitu pracuje lokalnie w przeglądarce. Nie wysyła danych do zewnętrznych usług i nie modyfikuje danych na serwerze uczelni.

## Testowanie

Kod sprawdzono pod kątem składni JavaScript, poprawności manifestu i archiwum ZIP. Nie można go przetestować w cudzej zalogowanej sesji USOS. Po instalacji warto sprawdzić: czy miniaturowe plany mieszczą się w swoich kartach, czy formularz ankiety i przyciski nadal działają oraz czy wszystkie odnośniki prowadzą do oryginalnych podstron.

---

## Nowości w 0.5.1

1. **Szerszy obszar profilu.** Zwiększono dostępną szerokość strony na dużych ekranach, również w kontenerze `.main-panel-inner` wewnątrz otwartego Shadow DOM komponentu `main-panel`.
2. **Poprawione kolumny.** Usunięto część ograniczeń odziedziczonych po starym układzie USOS, które mogły pozostawiać pusty szary obszar między główną częścią profilu a panelem bocznym.
3. **Czytelniejsza lista przedmiotów.** Uporządkowano odstępy, podziały i zawijanie długich wpisów bez zmiany tekstu, odnośników ani kolejności danych.
4. **Responsywność.** Przy szerokości poniżej 1120 px profil przechodzi do jednej kolumny.

## Nowości w 0.5.0

1. **Nowy wygląd profili pracowników UŚ.** Moduł działa wyłącznie na stronie profilu osoby (`_action=katalog2/osoby/pokazOsobe`).
2. **Uporządkowany układ.** Główna część profilu i panel boczny są układane w responsywną siatkę. Na węższych ekranach kolumny przechodzą do jednego układu pionowego.
3. **Czytelniejsze karty.** Panele informacji, danych kontaktowych i pozostałych danych profilu otrzymują spójne tło, obramowania, odstępy i typografię.
4. **Lepsza prezentacja informacji.** Pole „Stopnie i tytuły” jest formatowane jako czytelny wiersz z etykietą i wartością.
5. **Przełącznik w popupie.** Nowy wygląd profili można wyłączyć niezależnie od poprawek planu zajęć.

## Moduł profili pracowników

- Jest aktywowany tylko na trasie `_action=katalog2/osoby/pokazOsobe`.
- Nie przepisuje, nie usuwa i nie przenosi zawartości profilu. Zmienia wyłącznie prezentację istniejących elementów.
- Nie zmienia danych prowadzącego ani nie przypisuje tytułów na podstawie samego nazwiska.
- Style są ograniczone klasą `usos-modernizer-profile-page`, więc nie powinny wpływać na plan zajęć i inne podstrony.

## Nowości w 0.4.3

1. **Tytuły pobierane z oficjalnego profilu prowadzącego.** Po załadowaniu planu rozszerzenie przeszukuje także niewidoczne sloty szczegółów i rozpoczyna pobieranie profili, których linki są już dostępne. Dodatkowo próbuje przygotować dane po najechaniu kursorem lub przejściu klawiaturą na kartę. Odczytuje pole „Stopnie i tytuły”. Przykładowy wynik z pokazanego profilu: `dr hab. prof. UŚ`.
2. **Bez zgadywania stopni.** Tytuł jest dodawany wyłącznie wtedy, gdy został odnaleziony w oficjalnym polu na profilu albo był już obecny w danych zajęć. Samo nazwisko nie służy do ustalania stopnia.
3. **Pamięć podręczna.** Wynik jest zapamiętywany na czas otwartej karty przeglądarki. Kolejne zajęcia tego samego prowadzącego nie powodują ponownego pobierania tego samego profilu.
4. **Ograniczenie zapytań.** Rozszerzenie pobiera wyłącznie adresy HTTPS z tej samej domeny (`usosweb.us.edu.pl`), z wykorzystaniem bieżącej sesji USOS. Nie wysyła danych do zewnętrznych usług i nie potrzebuje dodatkowych uprawnień hosta.
5. Zachowano poprawki kalendarza: pełne przedziały godzin, przebudowane okno szczegółów, naprawę wadliwego HTML, poszerzony i wyśrodkowany plan.

## Jak działa odczyt stopnia

W oknie szczegółów zajęć rozszerzenie znajduje odnośnik w polu prowadzącego. Pobiera stronę profilu z tej samej domeny, a następnie szuka etykiety „Stopień i tytuł” lub „Stopień i tytuły” oraz wartości pola. Dodatkowo obsługuje nagłówek profilu jako źródło zapasowe. Odczytana wartość jest wyświetlana obok klikalnego imienia i nazwiska.

Jeżeli profil nie udostępnia rozpoznawalnego pola, rozszerzenie nie dopisuje stopnia. Niektóre profile mogą mieć inną strukturę HTML; w takim przypadku potrzebny będzie zrzut elementu z polem stopnia w DevTools, aby dodać kolejny selektor.

## Instalacja lub aktualizacja w Operze GX

1. Rozpakuj archiwum ZIP do nowego folderu.
2. Otwórz `opera://extensions`.
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Odśwież kartę USOS UŚ.

Przy aktualizacji możesz podmienić zawartość poprzedniego folderu i kliknąć przy rozszerzeniu ikonę odświeżenia. Nie uruchamiaj dwóch kopii rozszerzenia jednocześnie.

## Prywatność i uprawnienia

Rozszerzenie korzysta z uprawnienia `storage` do zapamiętywania przełączników. Odczyt tytułu wykonuje zwykłe żądanie GET do oficjalnej strony profilu na tej samej domenie USOSweb UŚ, z użyciem aktualnej sesji przeglądarki. Nie ma backendu, nie wysyła danych studenta do zewnętrznych serwerów i nie modyfikuje danych na serwerze uczelni.

## Testowanie

Kod sprawdzono pod kątem składni JavaScript i poprawności pliku manifestu oraz archiwum ZIP. Nie można go przetestować w cudzej zalogowanej sesji USOS, dlatego po instalacji sprawdź:

- czy w oknie szczegółów przy nazwisku pojawia się np. `dr hab. prof. UŚ`,
- czy nazwisko nadal pozostaje klikalnym odnośnikiem,
- czy w konsoli nie pojawia się błąd pobierania profilu,
- czy kalendarz i nawigacja działają tak jak w wersji 0.3.0.


## Hotfix 0.4.2

- Wykrywa profil także wtedy, gdy sam element `slot="dialog-person"` jest linkiem (wcześniejsze wyszukiwanie pomijało element główny).
- Sprawdza również atrybuty `data-href`, `data-url`, `onclick` oraz krótki łańcuch elementów nadrzędnych.
- Preferuje adresy routingu profilu użytkownika USOS.
- Najpierw odczytuje bezpośrednio pole `Stopień i tytuł/tytuły`, również gdy etykieta i wartość są w jednym elemencie tekstowym.
- Dodaje diagnostyczne ostrzeżenia w konsoli, gdy nie ma linku, pobranie się nie powiedzie lub profil nie zawiera rozpoznawalnego tytułu.


### 0.4.2
- Poprawiono odczyt stopni naukowych z pola „Stopnie i tytuły” na profilach pracowników UŚ (struktura `.uwb-side-defs .uwb-clearfix`).
- Zachowano ogólne mechanizmy awaryjne dla pozostałych układów profili.


## Hotfix 0.4.3 — wstępne pobieranie tytułów

- Rozszerzenie przeszukuje także niewidoczne sloty `dialog-person` w kartach planu, a nie tylko otwarte okno szczegółów.
- Jeżeli USOS udostępnił już odnośnik do profilu w ukrytych danych zajęć, profil jest pobierany od razu po załadowaniu planu.
- Jeżeli USOS tworzy dane prowadzącego dopiero przy otwieraniu szczegółów, rozszerzenie dodatkowo próbuje rozgrzać dane przy najechaniu kursorem lub przejściu klawiaturą na kartę.
- Wyniki są przechowywane oddzielnie od obietnic aktywnych zapytań. Po otwarciu okna szczegółów tytuł z pamięci podręcznej jest wstawiany synchronicznie, bez oczekiwania na kolejne żądanie.
- Zapytania do profili są ograniczone do maksymalnie trzech równoległych pobrań, aby nie obciążać niepotrzebnie USOS.
- Puste sloty nie są oznaczane jako przetworzone — gdy USOS uzupełni je później, rozszerzenie podejmie próbę ponownie.

**Ograniczenie:** pełne pobranie przed kliknięciem jest możliwe tylko dla profili, których linki USOS udostępnia już w DOM/ukrytych danych planu albo na karcie przed otwarciem. Jeśli USOS generuje link do prowadzącego wyłącznie po kliknięciu karty, rozszerzenie nie może znać adresu wcześniej bez odtworzenia wewnętrznego żądania USOS; w takim przypadku najechanie kursorem jest najwcześniejszym bezpiecznym punktem prefetchu.


## Wersja 0.5.0 — profile pracowników

- Dodano moduł `src/modules/staff-profile.js` oraz osobny arkusz `styles/profile.css`.
- Moduł rozpoznaje wyłącznie oficjalną trasę profilu pracownika UŚ.
- Dodano przełącznik „Nowy wygląd profili pracowników” w panelu rozszerzenia.
- Zmieniono układ paneli na responsywną siatkę, poprawiono karty, okładkę profilu, dane kontaktowe i wiersze z informacjami.
- Nie zmieniano logiki działającego modułu planu zajęć.


## Hotfix 0.5.1 — dopracowanie układu profilu

- Poszerzono kontener profilu do maksymalnie 1680 px i ustawiono go na pełną dostępną szerokość głównego obszaru.
- Dodano ograniczone do strony profilu reguły wewnątrz otwartego Shadow DOM `main-panel`, aby nadpisać stałą szerokość `.main-panel-inner`.
- Wymuszono pełną szerokość bezpośrednich kontenerów kolumn i kart, neutralizując stare szerokości, floaty i tła wrapperów powodujące pusty pas.
- Ulepszono czytelność listy przedmiotów i długich wpisów.
- Nie zmieniono logiki planu zajęć, pobierania tytułów ani zawartości profili.
