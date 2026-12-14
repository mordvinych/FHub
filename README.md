# FHub — MVP платформы о финансах и вкладах

Премиальный минималистичный MVP-каркас в чёрно-оранжевой палитре:
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Backend:** Python + FastAPI + SQLAlchemy + Alembic
- **База данных:** PostgreSQL
- **Инфраструктура:** Docker + Docker Compose

## Быстрый старт через Docker Compose

1. При необходимости скорректируйте переменные окружения в `.env` (шаблон — `.env.example`).
2. Запустите стек:

```bash
docker compose up --build
```

После запуска:
- **Сайт (Frontend):** http://localhost:3000
- **API (FastAPI):** http://localhost:8000/api/health
- **Swagger UI:** http://localhost:8000/docs

## Публичная ссылка через ngrok (чтобы поделиться сайтом)

1. Получите бесплатный токен в личном кабинете ngrok: https://dashboard.ngrok.com/get-started/your-authtoken
2. Вставьте его в корневой файл `.env`:
   ```env
   NGROK_AUTHTOKEN=ваш_токен
   ```
3. Запустите проект:
   ```bash
   docker compose up --build
   ```
4. Посмотрите ссылку прямо в консоли запуска или командой:
   ```bash
   docker compose logs -f ngrok
   ```
   В логах появится строка с `url=https://....ngrok-free.app` (по ней работают и фронт, и `/api/`).

## Локальный запуск для разработки (без Docker)

### Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend будет доступен на http://localhost:5173 (запросы `/api/*` автоматически проксируются на `http://localhost:8000`). Если бэкенд не запущен, интерфейс автоматически работает в демо-режиме на локальных тестовых данных.
