# USOS Modernizer UŚ — wersja 0.3.0

Rozszerzenie przeglądarki przygotowane wyłącznie dla USOSweb Uniwersytetu Śląskiego:

- https://usosweb.us.edu.pl/

## Nowości w 0.3.0

1. **Pełny przedział godzin na kartach.** Rozszerzenie najpierw odczytuje godzinę rozpoczęcia i zakończenia z pola szczegółów zajęć (`dialog-event`), a następnie z linii siatki CSS (`grid-row-start` / `grid-row-end`). Jeżeli USOS nie poda końca zajęć w żadnym z tych miejsc, przyjmuje 90 minut — zgodnie z dotychczasową informacją użytkownika, że zajęcia trwają 1,5 godziny.
2. **Odświeżone okno szczegółów.** Style obejmują tło, obramowania, nagłówek, przyciski i wiersze z informacjami o rodzaju zajęć, terminie, prowadzącym oraz sali. Selektory są ograniczone do otwartego Shadow DOM komponentu `timetable-entry`.
3. **Tytuły prowadzących — odczyt bez zgadywania.** Rozszerzenie sprawdza widoczny tekst, atrybuty `title`, `aria-label`, `data-title` i linki wewnątrz pola prowadzącego. Jeżeli USOS udostępnia skrót tytułu, zostaje on wyróżniony obok nazwiska. Jeżeli tytułu nie ma w danych strony, rozszerzenie go nie wymyśla ani nie przypisuje na podstawie samego nazwiska.
4. **Nowe przełączniki w panelu.** Można osobno włączyć/wyłączyć pełne godziny, odświeżony wygląd okna szczegółów i odczytywanie tytułów naukowych.
5. Zachowano poprawki kalendarza z wersji 0.2.1: natywny układ siatki, poszerzenie i wyśrodkowanie kontenera, nowoczesne karty oraz naprawę wadliwego HTML.

## Ważne ograniczenie dotyczące tytułów

Na podstawie przekazanych zrzutów widać, że USOS pokazuje w polu prowadzącego samo imię i nazwisko. Nie wiadomo jeszcze, czy tytuł naukowy znajduje się w ukrytym atrybucie, linku do profilu lub innym elemencie DOM. Wersja 0.3.0 odczytuje te możliwe źródła, ale nie odpytuje dodatkowych stron i nie zgaduje stopni naukowych. Jeżeli tytuł nie pojawi się po teście, potrzebny będzie zrzut HTML elementu `<div slot="dialog-person">` z DevTools. Wtedy można zdecydować, czy da się go pobrać z profilu prowadzącego, czy potrzebna będzie lokalna lista uzupełnień.

## Instalacja lub aktualizacja w Operze GX

1. Rozpakuj archiwum ZIP do nowego folderu.
2. Otwórz `opera://extensions`.
3. Włącz **Tryb dewelopera**.
4. Kliknij **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Odśwież kartę USOS UŚ.

Przy aktualizacji możesz też podmienić zawartość poprzedniego folderu i kliknąć przy rozszerzeniu ikonę odświeżenia.

## Prywatność i uprawnienia

Rozszerzenie korzysta z uprawnienia `storage` do zapamiętywania przełączników. Nie ma backendu, nie wysyła danych studenta i nie zmienia danych na serwerze uczelni. Wersja 0.3.0 nie wykonuje dodatkowych zapytań sieciowych do profili prowadzących. Wszystkie poprawki są nakładane lokalnie w przeglądarce.

## Testowanie

Kod sprawdzono pod kątem składni JavaScript i poprawności pliku manifestu. Rozszerzenia nie można uruchomić w cudzej zalogowanej sesji USOS, dlatego po instalacji należy zweryfikować:

- czy karty pokazują np. `11:30–13:00`,
- czy okno szczegółów ma nowy wygląd,
- czy obok prowadzącego pojawia się tytuł, jeżeli jest dostępny w danych USOS,
- czy kliknięcie kart, nawigacja między tygodniami i pozostałe funkcje USOS działają jak wcześniej.
