# msg-django-live-search

A reusable Django 5 product live-search component with debounced autocomplete suggestions, keyboard navigation, server-side form validation, and a full search results page.

**Live Demo:** https://msg-django-live-search.onrender.com/

## Features

- Live product suggestions via `/search/suggest/?q=` (top 8 `icontains` matches, minimum 2 characters)
- 300 ms vanilla JS debounce to avoid hitting the server on every keystroke
- Bolded matching text inside the suggestions dropdown
- Keyboard support (`ArrowDown`, `ArrowUp`, `Enter`, `Esc`) and a `'No results'` state
- Full results page keeping the searched query in the input box
- Server-side input validation using Django Forms with CSRF middleware active
- `python manage.py seed_demo` command that populates 220 demo products

## Local Setup

```bash
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

## Deploying to Render

- **Build Command:**
  ```bash
  pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate && python manage.py seed_demo
  ```
- **Start Command:**
  ```bash
  gunicorn config.wsgi
  ```
- **Environment Variables:**
  - `SECRET_KEY`: long random string
  - `DEBUG`: `False`
  - `ALLOWED_HOSTS`: your Render hostname (or rely on `RENDER_EXTERNAL_HOSTNAME`)

## Adding the `search` App to Another Django Project

1. Copy the `search/` directory into the root of your Django project.
2. Add `'search'` to `INSTALLED_APPS` in `settings.py`.
3. Mount the URLs in your project `urls.py`:
   ```python
   path("search/", include("search.urls")),
   ```
4. Run migrations and optionally seed demo data:
   ```bash
   python manage.py makemigrations search
   python manage.py migrate
   python manage.py seed_demo
   ```
5. Make sure `django.contrib.messages` and `django.contrib.staticfiles` are enabled in your project settings.
