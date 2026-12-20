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
