# Doorlist: Event Ticket Booking System

Doorlist is a full-stack web app for browsing events and booking tickets. People can register, search
upcoming events, choose how many tickets they want, and manage (or cancel) their bookings. Admins can add,
edit and delete events and add seats.

It was built for the Incubyte TDD kata "Event Ticket Booking System", test-first: the Django REST API and
the React interface each have their own test suite.

| | |
|---|---|
| **Backend** | Python, Django 5, Django REST Framework, SimpleJWT (token auth), SQLite file database |
| **Frontend** | React 19, Vite, React Router, Tailwind CSS v4, HTML5 / CSS3 |
| **Tests** | pytest + pytest-django (backend), Vitest + React Testing Library (frontend) |

## Screenshots

| | |
|---|---|
| ![Sign in](docs/screenshots/01-login.png) **Sign in** | ![Events dashboard](docs/screenshots/03-events.png) **Events dashboard** |
| ![Search and filters](docs/screenshots/04-search-filters.png) **Search and filters** | ![Booking dialog](docs/screenshots/05-booking-dialog.png) **Choosing the number of tickets** |
| ![My bookings](docs/screenshots/07-my-bookings.png) **My bookings** | ![Admin event list](docs/screenshots/09-admin-events.png) **Admin: manage events** |
| ![Duplicate code error](docs/screenshots/10-duplicate-code.png) **Admin: duplicate event code rejected** |

More screenshots are in [`docs/screenshots`](docs/screenshots).

## Features

**Everyone:** register and log in (JWT), see all upcoming events as ticket-shaped cards, search by name,
venue, category, date range and price range, and book tickets. The **Book** button is disabled when an
event is sold out or has already started.

**Signed-in users:** a booking dialog with a quantity stepper and live total, and a **My bookings** page with
a **Cancel** button on bookings that can still be cancelled.

**Admins:** add, edit and delete events, and add seats, from the **Manage events** page.

### Business rules (all enforced by the API, and covered by tests)

| Rule | Where it lives |
|---|---|
| Event codes are unique (case-insensitive, stored upper-case); a duplicate on create or update is rejected with a clear error | `events/serializers.py` + DB unique constraint |
| Ticket count must be a whole number >= 1 and <= seats available; invalid requests are rejected and seats do not change | `events/fields.py`, `bookings/services.py` |
| Past events cannot be booked | `bookings/services.py` |
| A booking stores user, event, tickets, total price (price at booking time x tickets), booking time, and status (confirmed or cancelled) | `bookings/models.py` |
| Only the booking's owner can cancel, only before the event starts, never twice; cancelling returns the tickets to the event | `bookings/services.py` |
| Only admins can create, update or delete events or add seats | `events/permissions.py` |
| An event that has bookings cannot be deleted (booking history is kept) | `Booking.event` uses `PROTECT`, handled in `events/views.py` |

## API

All endpoints except register and login need the header `Authorization: Bearer <access token>`.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | anyone | `{username, email, password}` creates a regular user |
| POST | `/api/auth/login` | anyone | returns `{access, refresh, user}` |
| GET | `/api/events` | user | upcoming events, soonest first |
| GET | `/api/events/search` | user | filters: `name`, `venue`, `category`, `date_from`, `date_to` (YYYY-MM-DD), `min_price`, `max_price` |
| GET | `/api/events/:id` | user | one event |
| POST | `/api/events` | **admin** | create an event |
| PUT / PATCH | `/api/events/:id` | **admin** | update an event |
| DELETE | `/api/events/:id` | **admin** | delete an event (409 if it has bookings) |
| POST | `/api/events/:id/add-seats` | **admin** | `{"seats": 50}` |
| POST | `/api/events/:id/book` | user | `{"tickets": 2}` |
| GET | `/api/bookings/me` | user | the logged-in user's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | cancel a booking |

## How it is organised

```
backend/
  accounts/   custom User model, register + login (JWT)
  events/     Event model, CRUD, search filters, add-seats, admin permission, seed command
  bookings/   Booking model and the booking / cancelling services
  config/     settings and URL routing
frontend/src/
  api/        fetch client (token, uniform errors) and one module per resource
  context/    AuthContext: current user, login, register, logout
  components/ Ticket shape, EventCard, BookingCard, dialogs (Modal, booking, confirm, event form, add seats), filters
  pages/      Login, Register, Events, MyBookings, AdminEvents, NotFound
  utils/      price/date formatting, category and availability rules
```

Design decisions worth knowing:

- **Services layer.** Booking and cancelling live in `bookings/services.py`, not in the views, so the rules
  are in one place and the views stay thin.
- **No overselling.** Both operations run in a database transaction and lock the rows they change.
- **Price snapshot.** `total_price` is stored on the booking, so changing an event's price later does not
  alter existing bookings.
- **One source of truth for "can I cancel?"** The API returns a `can_cancel` flag; the UI only displays it.
- **Admins are `is_staff` users.** Nobody can self-register as an admin (a test sends `is_staff: true` to
  prove it is ignored). Create admins with `createsuperuser`.

## Run it locally

You need Python 3.11+ and Node.js 20.19+ (or 22.12+).

### 1. Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py migrate
python manage.py createsuperuser        # this user becomes an admin
python manage.py seed_events            # optional: 10 sample events (safe to re-run)
python manage.py runserver              # http://127.0.0.1:8000
```
`python manage.py seed_events --refresh-times` moves the sample events back into the future if they have gone stale.

### 2. Frontend (in a second terminal)
```bash
cd frontend
npm install
npm run dev                             # http://localhost:5173
```
In development Vite proxies `/api` to the Django server, so no CORS setup is needed. For a production
build, set `VITE_API_URL` (see `frontend/.env.example`) and run `npm run build`.

### 3. Try it
Open http://localhost:5173, register, and book something. Sign in with the superuser to see **Manage events**.

## Tests

```bash
# backend
cd backend && python -m pytest

# frontend
cd frontend && npm test            # or: npm run coverage
```

## Test report

| Suite | Tests | Result | Coverage |
|---|---|---|---|
| Backend (pytest) | 136 | all passing | 100% of statements |
| Frontend (Vitest) | 181 | all passing | 98.6% statements, 95.2% branches |

Full output, including every test name and the per-file coverage tables:
[`docs/test-report-backend.txt`](docs/test-report-backend.txt) and
[`docs/test-report-frontend.txt`](docs/test-report-frontend.txt).

## How TDD was applied

For each feature the tests were written first and run to confirm they failed (for example, import errors
for code that did not exist yet), then the code was written to make them pass, then cleaned up. The
commit history follows that order: a `test:` commit for each feature, followed by the `feat:` commit that
makes it pass.

Please note one thing for transparency: the commits were assembled with a script after the work was
finished, in the order the work was done. The order is real, but the commit timestamps do not show how long
each step took. One refactor (moving the dialogs onto a shared `Modal` and the cards onto a shared `Ticket`
component) happened mid-way through the frontend work, and is included in the commits of the features it
touched.

## Known limitations

- The access token lasts one hour and there is no refresh endpoint; after that the user is sent to sign in again.
- The admin list shows upcoming events only, because the API's list endpoint excludes events that have started.
- SQLite is used for simplicity. Switching to PostgreSQL only needs the `DATABASES` setting changed.
- Lists are not paginated.
- Not deployed; it runs locally as described above.

## My AI Usage

### Which AI tools I used
I used one AI tool for this assessment: **Claude** (by Anthropic), through its chat interface. I did not use
GitHub Copilot or any other tool. The full, unedited conversation is saved in the [`prompts/`](prompts/) folder.

### How I used it
- **Understanding the brief.** I gave Claude the assessment PDF and asked it to explain the requirements,
  then chose the stack (Django + React) and the way of working: one step at a time, so I could run and check each part.
- **Planning and building step by step.** Claude proposed the order (auth, events, bookings, then the
  frontend) and generated the project files for each step. For each feature it wrote the tests first, ran
  them to show they failed, then wrote the implementation.
- **Design.** Claude proposed the visual design (the "Doorlist" name and the ticket-stub look) and built the React
  components, forms and dialogs.
- **Debugging and fixes.** I pasted my terminal errors and screenshots into the chat, and it helped diagnose
  them. For example, a conda environment that clashed with my virtual environment, files copied into the wrong
  folder, and sample events that showed odd start times because they had been written in UTC.
- **Documentation and git.** Claude drafted this README, the test reports, and a script that builds the commit
  history in test-then-code order with co-author trailers.

### What I did myself
I set up VS Code, the virtual environment and my GitHub repository, ran every command and the test suites on my
Mac, ran the app in the browser, and manually tested the flows end to end (registering, booking, cancelling, the
admin screens, the duplicate event code rule, adding seats to a sold-out event). I reported problems back and
asked for changes where something did not look or work right.

### Reflection
AI made this much faster than writing it alone, and working test-first through it kept every feature small and
checkable: I could see tests fail, then pass. It was also good at the details that are easy to forget, such as
locking rows to avoid overselling, keeping a price snapshot on each booking, and accessible dialogs.

It also made mistakes that I only caught by running things: instructions that assumed the wrong working
directory, and seed data in the wrong time zone. Its confidence is not proof, so the tests and trying the app
myself were what I trusted. The biggest risk with this way of working is shipping code I do not understand, so I
read through each part as it was added and can walk through the services, the permission rules and the React
data flow in the interview. Next time I would commit after every step as I go, instead of assembling the history
at the end.
