# ODS Chat

**Stworzone przez Karol Kopec 6 es sp11 Bialystok**

## Opis

ODS Chat to nowoczesna aplikacja czatowa z systemem logowania i API. Projekt zawiera:
- Stronę internetową z czatem (index.html)
- System logowania i rejestracji
- Backend API (Node.js/Express)
- Aplikację desktopową (Electron)
- Kody źródłowe w JavaScript, TypeScript i XML

## Funkcje

### 🌐 Strona internetowa
- Nowoczesny interfejs czatu
- System logowania i rejestracji
- Wiadomości w czasie rzeczywistym
- Responsywny design

### 🖥️ Aplikacja desktopowa
- Wersja na Windows 32-bit i 64-bit
- Powiadomienia na pulpicie
- Łączność przez API

### 🔧 API
- Autoryzacja JWT
- Endpoints dla czatu
- Zarządzanie użytkownikami

## Instalacja

### Uruchomienie serwera API:

```bash
npm install
npm start
```

Serwer uruchomi się na http://localhost:3000

### Uruchomienie aplikacji desktopowej:

```bash
cd electron
npm install
npm start
```

### Budowanie aplikacji Windows:

```bash
# Wersja 64-bit
npm run build:win64

# Wersja 32-bit
npm run build:win32

# Obie wersje
npm run build:all
```

## Struktura plików

```
ods-soft/
├── index.html          # Główna strona HTML
├── download.html      # Strona pobierania aplikacji
├── server.js          # Serwer API Node.js
├── package.json       # Zależności Node.js
├── tsconfig.json      # Konfiguracja TypeScript
├── css/
│   └── style.css      # Style CSS
├── js/
│   ├── api.js         # Klient API
│   └── chat.js        # Logika czatu
├── ts/
│   └── desktop-app.ts # Kod TypeScript aplikacji
├── config/
│   ├── app.xml        # Konfiguracja aplikacji
│   └── api-routes.xml # Dokumentacja API
└── electron/
    ├── main.js        # Główny proces Electron
    ├── preload.js     # Preload script
    └── package.json  # Zależności Electron
```

## API Endpoints

### Autentykacja
- `POST /api/auth/register` - Rejestracja
- `POST /api/auth/login` - Logowanie
- `GET /api/auth/me` - Dane użytkownika
- `POST /api/auth/logout` - Wylogowanie

### Czat
- `GET /api/chat/messages` - Pobierz wiadomości
- `POST /api/chat/messages` - Wyślij wiadomość
- `GET /api/chat/online` - Użytkownicy online

## Technologie

- **Frontend**: HTML, CSS, JavaScript, TypeScript
- **Backend**: Node.js, Express
- **Baza danych**: In-memory (do celów demonstracyjnych)
- **Autoryzacja**: JWT
- **Desktop**: Electron

## Autor

**Karol Kopec 6 es sp11 Bialystok**

## Licencja

MIT License

---

© 2024 Karol Kopec 6 es sp11 Bialystok
