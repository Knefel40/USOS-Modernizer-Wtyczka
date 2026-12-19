# USOS Modernizer UŚ — wersja 0.4.2

Rozszerzenie przeglądarki przygotowane wyłącznie dla USOSweb Uniwersytetu Śląskiego:

- https://usosweb.us.edu.pl/

## Nowości w 0.4.2

1. **Tytuły pobierane z oficjalnego profilu prowadzącego.** Jeżeli okno szczegółów zawiera link do profilu na tej samej domenie USOSweb UŚ, rozszerzenie pobiera jego stronę i odczytuje pole „Stopień i tytuły”. Przykładowy wynik z pokazanego profilu: `dr hab. prof. UŚ`.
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
