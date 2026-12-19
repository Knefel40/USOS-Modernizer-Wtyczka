# USOS Modernizer UŚ

**USOS Modernizer UŚ** rozwijam jako rozszerzenie przeglądarki, które odświeża interfejs USOSweb Uniwersytetu Śląskiego i poprawia wybrane niedogodności widoczne po stronie przeglądarki. Projekt powstał z myślą o wygodniejszym korzystaniu z planu zajęć, ocen, profili pracowników i najczęściej używanych funkcji systemu.

Rozszerzenie działa na stronie [usosweb.us.edu.pl](https://usosweb.us.edu.pl/). Nie zastępuje systemu USOS ani nie zmienia danych na serwerach uczelni. Zależy mi na zachowaniu oryginalnych odnośników, formularzy i mechanizmów obsługi systemu.

## Funkcje

- **Plan zajęć** — szerszy i czytelniejszy kalendarz, pełne przedziały godzin, poprawki błędnie wyświetlanego HTML oraz odświeżone okno szczegółów.
- **Tytuły naukowe prowadzących** — odczytywanie stopni i tytułów z oficjalnych profili pracowników UŚ.
- **Profile pracowników** — uporządkowany układ profilu, danych kontaktowych i list przedmiotów.
- **Pulpit studenta** — przebudowany układ najważniejszych informacji, podglądów planu, ankiet, podpięć i skrótów.
- **Oceny końcowe** — czytelniejsze zestawienie przedmiotów, liczniki, wyszukiwarka, filtry statusów oraz sekcja dodatkowych informacji.
- **Ustawienia modułów** — możliwość włączania i wyłączania poszczególnych usprawnień.

## Instalacja w Operze GX lub przeglądarce Chromium

1. Pobierz archiwum ZIP wybranego wydania i rozpakuj je do osobnego folderu.
2. Otwórz stronę rozszerzeń przeglądarki (`opera://extensions` w Operze GX lub `chrome://extensions` w Google Chrome).
3. Włącz **Tryb dewelopera**.
4. Wybierz **Załaduj rozpakowane** i wskaż folder zawierający `manifest.json`.
5. Otwórz lub odśwież USOSweb Uniwersytetu Śląskiego.

Przy aktualizacji należy załadować folder nowego wydania i wyłączyć starszą kopię rozszerzenia, aby uniknąć jednoczesnego działania dwóch wersji.

## Ustawienia

Panel rozszerzenia pozwala niezależnie włączać i wyłączać dostępne moduły. Ustawienia są zapisywane lokalnie w pamięci przeglądarki.

## Prywatność

Rozszerzenie działa lokalnie w przeglądarce. Korzysta z uprawnienia `storage` do zapamiętywania ustawień. Nie wysyła danych studenta do zewnętrznych usług. Pobieranie informacji o stopniach prowadzących odbywa się z oficjalnych stron USOSweb UŚ, w ramach bieżącej sesji użytkownika.

## Zakres działania

Projekt jest przygotowany dla instalacji USOSweb Uniwersytetu Śląskiego. Poszczególne widoki mogą różnić się zależnie od uprawnień konta, programu studiów, semestru i danych udostępnianych przez USOS.

## Historia wydań

### 0.7.3 — poprawka sekcji informacyjnej ocen

- Poprawiłem wykrywanie oryginalnego komponentu `info-box` na stronie ocen końcowych.
- Przenoszony jest cały komponent, a nie fragment jego zawartości wewnątrz Shadow DOM.
- Dopasowywanie komunikatu uwzględnia cudzysłowy w sformułowaniu „stare” oceny.
- Dodałem wykrywanie oparte na położeniu komponentu względem tabeli jako zabezpieczenie na wypadek zmian treści lub znaczników po stronie USOS.
- Oryginalny węzeł i jego zawartość pozostają zachowane; przenoszę go pod tabelę, do sekcji dodatkowych informacji.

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
