# API Observability and Analytics Dashboard

A React-based dashboard for visualizing API traffic, request performance, and error analytics from the API Observability and Analytics Platform.

## Features

- Cookie-based authentication
- API traffic and request statistics
- Average latency and error-rate metrics
- Top API endpoints by request volume
- API request and status visualizations
- Automatic dashboard data refresh
- Light and dark themes
- Responsive dashboard layout
- Loading, error, and empty states

## Tech Stack

| Category      | Technology       |
| ------------- | ---------------- |
| Frontend      | React 19         |
| Build Tool    | Vite 8           |
| Styling       | Tailwind CSS 4   |
| Routing       | React Router 7   |
| Data Fetching | TanStack Query 5 |
| HTTP Client   | Axios            |
| Charts        | Recharts 3       |
| Icons         | Lucide React     |

## Getting Started

### Prerequisites

- Node.js
- npm
- A running instance of the API Observability and Analytics Platform backend

### Installation

Clone the repository and install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=/api
VITE_ERROR_REPORT_URL=
```

The development server proxies `/api` requests to the backend configured in `vite.config.js`.

Update the proxy target if your backend runs on a different host or port.

### Run Locally

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Production Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```text
src/
├── api/
│   └── api.js
├── components/
│   ├── charts/
│   ├── layout/
│   ├── ui/
│   ├── Login.jsx
│   ├── StatsGrid.jsx
│   ├── TopEndpoints.jsx
│   ├── ThemeSelector.jsx
│   └── ErrorBoundary.jsx
├── constants/
├── contexts/
├── hooks/
├── lib/
├── pages/
├── App.jsx
├── index.css
└── main.jsx
```

## Architecture

The dashboard consumes analytics data exposed by the backend API.

```text
React Dashboard
      |
      v
Axios API Client
      |
      v
Backend API Gateway
      |
      v
Analytics API
      |
      v
Processed API Metrics
```

TanStack Query manages server-state caching and periodic dashboard refreshes.

## Authentication

The dashboard uses cookie-based authentication through the backend API.

API requests include credentials, allowing the browser to send the authentication cookie where permitted by the configured cookie and CORS policies.

## Configuration

| Variable                | Description                                  |
| ----------------------- | -------------------------------------------- |
| `VITE_API_BASE_URL`     | Base URL for backend API requests            |
| `VITE_ERROR_REPORT_URL` | Optional production error-reporting endpoint |

## License

MIT
