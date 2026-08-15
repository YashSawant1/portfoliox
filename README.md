# PortfolioX

PortfolioX is a full-stack paper-trading and portfolio management web application that simulates an Indian equity investing platform.

Users can create an account, receive ₹1,00,000 in virtual capital, explore large-cap NSE stocks, place market and limit orders, maintain holdings, and track portfolio performance and profit/loss.

The project is designed as a realistic full-stack trading simulation rather than a real brokerage platform.

---

## Features

### Authentication

- Investor self-registration
- Email/password login
- JWT authentication
- Access and refresh tokens
- Google Sign-In
- Protected frontend routes
- Logout
- Password reset/forgot-password flow
- Django Admin for administrative operations

### Virtual Trading Account

Every newly registered investor receives:

₹1,00,000 virtual starting balance

The balance is used exclusively for simulated trading.

Buying shares reduces the virtual cash balance.

Selling shares credits the corresponding simulated sale proceeds back to the virtual cash balance.

---

## NSE Large-Cap Stock Universe

PortfolioX focuses on the NIFTY 100 universe rather than loading the entire NSE equity market.

The application includes a Django management command:

```bash
python manage.py sync_nifty100
```

This synchronizes the application's active stock universe with NIFTY 100 constituents.

Stocks outside the selected universe can remain in the database as inactive securities so that historical order references are preserved.

---

## Market Data

PortfolioX currently uses Yahoo Finance-derived market data for educational and demonstration purposes.

Stock information includes:

- Current/LTP-style price
- Previous close
- Day high
- Day low
- Price change
- Percentage change
- Market status

Stock prices are refreshed only when the Indian equity market is considered open by the application.

When the market is closed, PortfolioX retains the last stored market price instead of generating artificial price movements.

### Optimized Quote Fetching

The application avoids refreshing the entire NIFTY 100 universe whenever an investor opens an individual stock.

Instead:

```text
Investor opens stock
        |
        v
Stock details loaded from PostgreSQL
        |
        v
Page renders
        |
        v
Only selected stock quote is refreshed
        |
        v
Latest price stored in database
```

This significantly reduces unnecessary external market-data requests.

---

## Trading Engine

PortfolioX supports simulated BUY and SELL transactions.

### Market Orders

A market order uses the latest market-derived price available to the application.

Example:

```text
Current TCS price = ₹3,200

BUY 10 TCS

Estimated transaction value:

₹3,200 × 10
= ₹32,000
```

The corresponding amount is deducted from the investor's virtual cash balance when the simulated order executes.

### Limit BUY Orders

An investor can specify the maximum price they are willing to pay.

Example:

```text
Current price = ₹3,200

Investor places:

BUY 10
Limit price = ₹3,150
```

The order remains pending until the simulated market price reaches the required condition.

### Limit SELL Orders

An investor can specify the minimum price at which they want to sell.

Example:

```text
Current price = ₹3,200

Investor places:

SELL 10
Limit price = ₹3,300
```

The order remains pending until the simulated market price reaches the required condition.

### DAY Orders

Limit orders are treated as DAY-style simulated orders.

If the required price condition is not reached within the configured trading session, the order can expire instead of remaining indefinitely active.

---

## Portfolio & Holdings

PortfolioX automatically calculates investor holdings from executed transactions.

For every holding, the application can display:

- Stock
- Quantity
- Average purchase price
- Invested value
- Current price
- Current value
- Unrealized P&L
- Realized P&L
- Return percentage

---

## Profit & Loss

### Unrealized P&L

For shares still held:

```text
Unrealized P&L =
Current Value - Invested Value
```

Example:

```text
Average purchase price = ₹1,000
Quantity = 10
Current price = ₹1,100

Invested value = ₹10,000
Current value = ₹11,000

Unrealized P&L = +₹1,000
```

### Realized P&L

Once shares are sold, the resulting profit or loss is reflected as realized P&L according to the application's transaction calculations.

---

## Dashboard

The investor dashboard provides a consolidated portfolio overview.

It includes:

- Virtual cash balance
- Invested value
- Current portfolio value
- Account value
- Unrealized P&L
- Realized P&L
- Total P&L
- Portfolio return percentage
- Number of holdings
- Current holdings
- Recent orders

Account value is conceptually:

```text
Account Value =
Virtual Cash Balance
+
Current Market Value of Holdings
```

---

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- React Router
- Axios
- Recharts
- Lucide React
- Responsive CSS
- Nginx for containerized frontend serving

### Backend

- Python
- Django
- Django REST Framework
- SimpleJWT
- PostgreSQL
- REST APIs
- Transaction-safe order processing
- Django management commands
- Gunicorn

### Market Data

- Yahoo Finance-derived quotes
- NSE/NIFTY stock-master synchronization

### Authentication

- JWT access tokens
- JWT refresh tokens
- Google OAuth / Google Sign-In
- Django authentication

### Infrastructure

- Docker
- Docker Compose
- PostgreSQL container
- Django/Gunicorn container
- React/Nginx container
- Environment-based configuration
- Persistent PostgreSQL Docker volume

---

## Architecture

```text
                    Investor
                       |
                       v
               React + Vite UI
                       |
                     Axios
                       |
                       v
                Django REST API
                 /           \
                /             \
               v               v
       Trading Engine      Market Service
               |               |
               |               v
               |        Market Data Provider
               |
               v
           PostgreSQL
               |
       ------------------
       |        |       |
       Users  Orders  Stocks
               |
            Holdings
```

Containerized architecture:

```text
+---------------------------------------------------+
|                   Docker Compose                  |
|                                                   |
|   +---------------+                               |
|   |   Frontend    |                               |
|   | React + Nginx |                               |
|   +-------+-------+                               |
|           |                                       |
|           v                                       |
|   +---------------+        +------------------+   |
|   |    Backend    |------->|    PostgreSQL    |   |
|   | Django/DRF    |        |    Database      |   |
|   | + Gunicorn    |        +------------------+   |
|   +---------------+                               |
|           |                                       |
+-----------|---------------------------------------+
            |
            v
     Market Data Provider
```

---

## Project Structure

```text
portfoliox/
│
├── backend/
│   ├── accounts/
│   ├── investments/
│   ├── market/
│   │   ├── management/
│   │   │   └── commands/
│   │   ├── providers/
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   │
│   ├── config/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   │
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── nginx.conf
│   ├── package.json
│   └── package-lock.json
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

# Running PortfolioX with Docker

## Prerequisites

Install:

- Docker Desktop
- Docker Compose
- Git

Clone the repository:

```bash
git clone <YOUR-GITHUB-REPOSITORY-URL>
```

Move into the project:

```bash
cd portfoliox
```

---

## Environment Configuration

Create:

```text
.env
```

in the project root.

You can start from:

```text
.env.example
```

Example:

```env
DJANGO_SECRET_KEY=change-me

DEBUG=True

ALLOWED_HOSTS=127.0.0.1,localhost,backend

DB_NAME=portfoliox_db
DB_USER=postgres
DB_PASSWORD=change-me

FRONTEND_URL=http://localhost:5173

VITE_API_URL=http://127.0.0.1:8000/api/

GOOGLE_CLIENT_ID=

MARKET_HOLIDAYS=
```

Never commit the real `.env` file.

---

## Build Containers

```bash
docker compose build
```

---

## Start PortfolioX

```bash
docker compose up -d
```

Check container status:

```bash
docker compose ps
```

Expected services:

```text
portfoliox_frontend
portfoliox_backend
portfoliox_db
```

The PostgreSQL container should report a healthy status after initialization.

---

## Run Database Migrations

```bash
docker compose exec backend python manage.py migrate
```

---

## Load NIFTY 100 Stocks

```bash
docker compose exec backend python manage.py sync_nifty100
```

---

## Create Django Administrator

```bash
docker compose exec backend python manage.py createsuperuser
```

Follow the terminal prompts to create the administrator account.

---

## Open PortfolioX

Frontend:

```text
http://localhost:5173
```

Django Admin:

```text
http://localhost:8000/admin/
```

Backend API:

```text
http://localhost:8000/api/
```

---

## Stop Containers

```bash
docker compose down
```

The PostgreSQL database is stored in a named Docker volume, allowing application data to persist across normal container restarts.

Do not casually run:

```bash
docker compose down -v
```

because `-v` removes the associated Compose volumes and can delete the Docker PostgreSQL data.

---

# Running Without Docker

The project can also be run locally for development.

## Backend

Move to:

```bash
cd backend
```

Create and activate a Python virtual environment.

Windows:

```bash
python -m venv venv

venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run migrations:

```bash
python manage.py migrate
```

Start Django:

```bash
python manage.py runserver
```

Backend:

```text
http://127.0.0.1:8000
```

---

## Frontend

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start Vite:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

---

# Environment Variables

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | Django cryptographic secret |
| `DEBUG` | Django debug mode |
| `ALLOWED_HOSTS` | Allowed Django hosts |
| `DB_NAME` | PostgreSQL database |
| `DB_USER` | PostgreSQL user |
| `DB_PASSWORD` | PostgreSQL password |
| `DB_HOST` | Database host when applicable |
| `DB_PORT` | PostgreSQL port when applicable |
| `FRONTEND_URL` | Frontend origin |
| `VITE_API_URL` | Django API URL used by React |
| `GOOGLE_CLIENT_ID` | Google authentication client ID |
| `MARKET_HOLIDAYS` | Configured market holidays |

---

# Security

Sensitive configuration is loaded through environment variables.

The following should never be committed:

```text
.env
database passwords
Django secret keys
private API credentials
OAuth secrets
```

Only `.env.example` should be committed as a configuration template.

For an internet-facing production deployment, `DEBUG` must be disabled and Django's production security settings should be reviewed.

---

# Current Limitations

PortfolioX is a paper-trading simulator and is **not a registered broker, exchange, depository participant, investment adviser, or real-money trading platform**.

The current market-data provider is suitable for demonstration and educational use but should not be considered an exchange-grade real-time feed.

Prices may be delayed, unavailable, or differ from broker/exchange LTP.

Consequently, simulated order execution may differ from what would occur on a real exchange.

---

# Future Improvements

## Real Brokerage Integration

Replace the demonstration market-data/trading layer with an authorized broker/exchange integration.

Potential functionality:

- Real-time streaming market data
- WebSocket price feeds
- Actual order placement
- Broker order IDs
- Order status synchronization
- Trade book
- Position synchronization
- Exchange acknowledgements

---

## Wallet & Payments

Add a real wallet architecture with:

- UPI
- Google Pay-compatible payment flow through an authorized payment provider
- Bank deposits
- Withdrawals
- Transaction ledger
- Payment reconciliation
- Deposit/withdrawal history

Real-money functionality would require appropriate financial, regulatory, security and payment infrastructure before deployment.

---

## Brokerage & Charges

A future brokerage module could calculate charges based on the selected broker's then-current published pricing, including applicable items such as:

- Brokerage
- STT
- Exchange transaction charges
- GST
- SEBI charges
- Stamp duty

Brokerage values should come from configurable rules rather than being permanently hard-coded.

---

## Mutual Funds & ETFs

Future investment-product support could include:

- ETFs
- Mutual funds
- SIPs
- NAV tracking
- Investment goals
- Asset allocation
- Portfolio diversification

---

## Advanced Trading

Potential additions:

- Stop-loss orders
- Stop-loss market orders
- GTT-style simulated orders
- Candlestick charts
- Watchlists
- Price alerts
- Historical charts
- Order modification
- Order cancellation
- Portfolio analytics

---

## Backend Improvements

Potential production improvements:

- Redis caching
- Celery
- Celery Beat
- Background market-data workers
- WebSockets
- Django Channels
- Rate limiting
- Structured logging
- Monitoring
- Automated tests
- CI/CD
- Cloud deployment

A production market-data architecture could evolve toward:

```text
Market Feed
     |
     v
Background Worker
     |
     v
Redis
     |
     +----------+
     |          |
     v          v
PostgreSQL   WebSocket
                |
                v
              React
```

This would allow price updates without requiring repeated synchronous requests from individual pages.

---

# Production Deployment Notes

The current Docker setup is designed primarily for local/containerized demonstration.

Before exposing PortfolioX publicly:

- Set `DEBUG=False`
- Use a strong production `DJANGO_SECRET_KEY`
- Configure production `ALLOWED_HOSTS`
- Configure trusted CSRF origins
- Enforce HTTPS
- Protect database credentials
- Configure production email delivery
- Add monitoring/logging
- Configure backups
- Run Django's deployment checks
- Use an appropriate production market-data provider

---

# Disclaimer

PortfolioX is an educational and portfolio demonstration project.

It uses virtual funds and simulated order execution.

No real securities are purchased or sold through the application.

Market information displayed by the application should not be relied upon for investment decisions or actual trading.

---

# Author

Developed as a full-stack software engineering portfolio project demonstrating:

- React frontend development
- Django REST API development
- PostgreSQL data modelling
- Authentication and authorization
- Trading-domain business logic
- External market-data integration
- Transaction processing
- Docker containerization
- Full-stack application architecture