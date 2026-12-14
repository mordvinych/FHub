# FHub

Веб-платформа финансовой грамотности, анализа банковских вкладов, моделирования сложного процента и управления личными финансовыми целями.

## Основные возможности

- **Обзор и каталог вкладов (`/`, `/invest`):** актуальные предложения банков, фильтрация по параметрам, детальные условия и сохранение в избранное.
- **Подбор стратегии и сравнение инструментов (`/invest`):** расчёт распределения капитала по горизонту, ликвидности и отношению к риску с сохранением сценариев.
- **Калькулятор сложного процента (`/calculator`):** визуализация роста капитала с учётом регулярных пополнений и капитализации.
- **Обучение и база знаний (`/learn`, `/glossary`):** структура образовательных модулей, разбор финансовых терминов и типичных рисков.
- **Тарифы (`/pricing`):** сравнение доступных планов подписки.
- **Личный кабинет (`/cabinet`):** финансовый профиль и оценка ежемесячного остатка, избранные вклады, история стратегий и расчётов, трекинг финансовых целей.
- **Безопасность аккаунта:**
  - хэширование паролей `Argon2id`;
  - короткоживущий `access_token` в памяти и `refresh_token` в `HttpOnly` cookie с ротацией и проверкой `Origin`;
  - двухфакторная аутентификация через **Google Authenticator** (с шифрованием секрета и защитой от повторного использования кода);
  - смена пароля в кабинете, сброс пароля по Google Authenticator, кнопка выхода на всех устройствах (`token_version`);
  - rate limiting на критичных эндпоинтах и security-заголовки / CSP в Nginx.

## Стек технологий

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React
- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2, Alembic, PyJWT, `argon2-cffi`, PyOTP, Cryptography
- **База данных:** PostgreSQL 16
- **Инфраструктура:** Docker, Docker Compose, Nginx

## Быстрый запуск через Docker Compose

1. Создайте файл `.env` на основе шаблона `.env.example`:
   ```bash
   cp .env.example .env
   ```
2. Заполните в `.env` собственные значения для `DB_PASSWORD`, `JWT_SECRET_KEY` (от 32 символов), `TOTP_ENCRYPTION_KEY` (Fernet-ключ) и `CORS_ORIGINS`.  
   *(При `ENVIRONMENT=production` документация `/docs` отключена; для локальной разработки можно поставить `ENVIRONMENT=development`.)*
3. Соберите и запустите контейнеры:
   ```bash
   docker compose up -d --build
   ```

После запуска:
- **Сайт (Nginx):** `http://localhost:3000`
- **Проверка API:** `http://localhost:3000/api/health`

### Временная публикация через ngrok (опционально)

Для локальной демонстрации без домена добавьте `NGROK_AUTHTOKEN` в `.env` и запустите профиль `tunnel`:
```bash
docker compose --profile tunnel up -d
docker compose logs -f ngrok
```

## Проверки и тесты

**Backend (`pytest`):**
```bash
docker exec fhub-backend pytest -v
```

**Frontend (TypeScript + production build):**
```bash
cd frontend
npm run build
```

## Локальная разработка без Docker

**Backend:**
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Frontend будет доступен на `http://localhost:5173` (запросы `/api/*` проксируются на `http://localhost:8000`).

---

Материалы платформы носят информационно-образовательный характер и не являются индивидуальной инвестиционной рекомендацией (ИИР).
