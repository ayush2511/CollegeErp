# Login API

ASP.NET Core API for the React login page, using environment-based credentials.

## Requirements

- .NET 8 SDK

## Setup

1. Set environment variables for the login credentials (see `.env.example` for reference):

```powershell
$env:LOGIN_USER="admin"
$env:LOGIN_PASSWORD="YourPassword@123"
```

2. Start the API:

```powershell
cd backend
dotnet restore
dotnet run
```

The API runs at `http://localhost:5088`.

## Endpoints

- `GET /api/health`
- `POST /api/login`

Example login body:

```json
{
  "userId": "admin",
  "password": "YourPassword@123"
}
```
