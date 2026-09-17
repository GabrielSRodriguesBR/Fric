# Fric.

## Stack
.NET 8, ASP.NET Core, EF Core, SQLite, Identity, JWT, FluentValidation e Swagger. React, TypeScript, Vite, Tailwind CSS, React Router, React Hook Form e Axios.

## Pré-requisitos
.NET SDK 8.0.424 ou patch posterior da mesma versão, Node.js 22.12+ (ou 24), npm. Para containers: Docker com Compose.

## Como rodar localmente
Na raiz, gere uma chave local (uma única vez):
```powershell
node -e "const fs=require('fs'); if(!fs.existsSync('.env')) fs.writeFileSync('.env','JWT_KEY='+require('crypto').randomBytes(48).toString('base64')+'\n')"
$env:Jwt__Key = (Get-Content .env | Where-Object { $_ -like 'JWT_KEY=*' }) -replace '^JWT_KEY=', ''
dotnet run --project src/Fric.Api
```
Em outro terminal:
```powershell
cd frontend
npm ci
npm run dev
```
Crie uma conta pela interface e conclua as cinco etapas do perfil. O banco local é criado em `src/Fric.Api/data`; migrations são aplicadas na inicialização.

## Como rodar com Docker
Gere o arquivo `.env` como acima e execute:
```sh
docker compose up --build -d
```
SQLite persiste no volume `fric-data`.

## Como executar migrations
```powershell
dotnet tool restore
$env:ConnectionStrings__Default = "Data Source=$PWD/src/Fric.Api/data/fric.db"
New-Item -ItemType Directory -Force src/Fric.Api/data
dotnet ef database update --project src/Fric.Infrastructure --startup-project src/Fric.Api
```
Para alterações no modelo: `dotnet ef migrations add Nome --project src/Fric.Infrastructure --startup-project src/Fric.Api --output-dir Persistence/Migrations`.

## URLs frontend/backend
- Frontend: http://localhost:5173
- Backend: http://localhost:5080/api
- Swagger (desenvolvimento local): http://localhost:5080/swagger
