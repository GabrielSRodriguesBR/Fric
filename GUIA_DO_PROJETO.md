# Fric. — Guia do projeto e continuidade por agentes de IA

Atualizado em 18/09/2026. Implementação de referência: commit `cc31088`.
Repositório privado: https://github.com/GabrielSRodriguesBR/Fric. Branch principal: `main`.

Este documento permite continuar o desenvolvimento a partir de um clone, sem depender da conversa original, da máquina anterior ou dos arquivos locais de verificação. Os caminhos abaixo são relativos à raiz do repositório.

## 1. Como usar este guia

1. Leia as orientações atuais em `AGENTS.md`, este guia e o pedido mais recente do usuário.
2. Verifique `git status --short --branch` e os arquivos envolvidos antes de alterar código.
3. Use as seções 2–12 como descrição da implementação no commit de referência. Confirme no código o que tiver mudado desde então.
4. Consulte o apêndice para a especificação original integral: todas as 46 seções, exemplos, entidades, telas, regras e restrições foram preservados.
5. Trabalhe sobre a implementação existente; a ordem de construção do apêndice é histórica e não significa recriar a solução.
6. Se uma nova solicitação alterar o escopo, registre a decisão e atualize as partes afetadas deste guia.

A solicitação posterior de criar este guia autoriza esta documentação detalhada, apesar da preferência inicial por documentação curta. O `README.md` continua sendo o guia rápido de execução.

## 2. Produto, propósito e escopo

O Fric. é um Micro-SaaS para entender o impacto financeiro de uma compra antes de decidir. Ele oferece contexto em dinheiro, tempo de trabalho, comprometimento mensal e possível atraso de uma meta. A decisão pertence ao usuário.

Fluxo essencial já implementado:

```text
Criar conta / entrar
  → configurar perfil em cinco etapas e conferir resumo
  → Home
  → criar meta opcional
  → analisar compra à vista ou parcelada
  → consultar resultado
  → escolher comprar, desistir ou esperar
  → confirmar em tela própria
  → consultar histórico e revisar pausas concluídas
```

Prioridades: simplicidade, baixo custo, poucas dependências, código limpo, mobile first e facilidade de evolução. Não acrescentar funcionalidades por iniciativa própria.

A aplicação registra decisões; não executa pagamentos. Não há integração bancária, importação de transações ou atualização automática do orçamento ao confirmar uma compra. Os valores do perfil são informados e atualizados pelo usuário.

O escopo exclui Open Finance, IA generativa, extensão Chrome, push, e-mails, gateway de pagamento, assinaturas, integrações com lojas, leitura de produtos, OCR, monitoramento de preços, machine learning, login social, tema escuro, PWA e aplicativo nativo. Não preparar abstrações antecipadas para essas funcionalidades.

## 3. Stack e arquitetura implementada

### 3.1 Tecnologias

| Área | Implementação |
| --- | --- |
| Backend | .NET 8, ASP.NET Core Web API com Controllers |
| Persistência | EF Core 8.0.30 e SQLite |
| Autenticação | ASP.NET Core Identity, JWT Bearer 8.0.30 |
| Validação | FluentValidation 11.11.0 |
| Documentação da API | Swashbuckle 6.9.0 / Swagger |
| Frontend | React 19, TypeScript 5.9, Vite 7 |
| Interface | Tailwind CSS 4, CSS próprio, Inter local via `@fontsource/inter` |
| Formulários e navegação | React Hook Form 7 e React Router 7 |
| HTTP | Axios |
| Execução em containers | Docker Compose, backend .NET e frontend estático servido por Nginx |

As versões exatas do backend estão nos arquivos `.csproj` e no manifesto `.config/dotnet-tools.json`. O frontend usa intervalos no `package.json`; o `package-lock.json` registra as versões resolvidas. Use `npm ci` em um clone.

Não introduzir microservices, CQRS, MediatR, Redis, RabbitMQ, Kubernetes, Redux, bibliotecas grandes de UI ou camadas sem necessidade real.

### 3.2 Organização e dependências

```text
Fric.sln
global.json
.config/dotnet-tools.json
src/
  Fric.Api/
    Controllers/
    ApiSupport.cs
    Program.cs
    appsettings.json
    Properties/launchSettings.json
    Dockerfile
  Fric.Core/
    DTOs/Contracts.cs
    Entities/Models.cs
    Interfaces/IFinancialRepository.cs
    Services/PurchaseImpactService.cs
    Validation/Validators.cs
  Fric.Infrastructure/
    Persistence/
      FinancialRepository.cs
      FricDbContext.cs
      FricDbContextFactory.cs
      Migrations/
frontend/
  src/
    components/ui.tsx
    layouts/AppLayout.tsx
    pages/
    services/api.ts
    models/index.ts
    hooks/
    utils/format.ts
    App.tsx
    main.tsx
    styles.css
  vite.config.ts
  nginx.conf
  Dockerfile
docker-compose.yml
README.md
AGENTS.md
GUIA_DO_PROJETO.md
```

Referências entre projetos: `Fric.Api → Fric.Core + Fric.Infrastructure`; `Fric.Infrastructure → Fric.Core`. O Core não depende de EF Core ou ASP.NET Identity.

| Local | Responsabilidade e ponto de extensão |
| --- | --- |
| `Fric.Api/Program.cs` | Injeção de dependências, Identity/JWT, SQLite, validação, tratamento de exceções, limites de requisições, Swagger e aplicação de migrations |
| `Fric.Api/Controllers/` | Rotas HTTP, identificação do usuário, busca dos registros, coordenação e respostas |
| `Fric.Api/ApiSupport.cs` | `ValidationFilter`, `ApiExceptionHandler`, `TokenService` e base `UserController` |
| `Fric.Core/Services/PurchaseImpactService.cs` | Cálculos financeiros e regras de transição das decisões |
| `Fric.Core/DTOs/Contracts.cs` | Contratos de entrada/saída e conversão das entidades em respostas |
| `Fric.Core/Validation/Validators.cs` | Validação dos contratos antes da execução dos Controllers |
| `Fric.Infrastructure/Persistence/FinancialRepository.cs` | Consultas filtradas por usuário e persistência; uma implementação simples, sem repository genérico |
| `Fric.Infrastructure/Persistence/FricDbContext.cs` | Identity, tabelas financeiras, índices e relacionamentos |
| `Fric.Infrastructure/Persistence/FricDbContextFactory.cs` | Criação do contexto para ferramentas EF em tempo de desenvolvimento |

Os Controllers não calculam impacto. O perfil expõe `freeMoney` pela conversão de DTO no Core; o frontend também deriva a mesma subtração para o resumo do onboarding. Os resultados de análise vêm da API.

### 3.3 Caminho de uma requisição

```text
Página React / React Hook Form
  → Axios com URL relativa /api e Bearer JWT
  → proxy Vite em desenvolvimento ou Nginx no Docker
  → autenticação + autorização + validação da API
  → Controller
  → PurchaseImpactService quando houver cálculo/decisão
  → FinancialRepository / FricDbContext
  → SQLite
  → DTO camelCase, enums como strings
  → feedback ou navegação na interface
```

O proxy mantém frontend e API na mesma origem para o navegador. Não há uma configuração de CORS para hospedar as duas partes em origens diferentes.

## 4. Modelo de dados e decisões de persistência

Todos os campos originalmente solicitados estão no apêndice. A fonte atual dos modelos é `src/Fric.Core/Entities/Models.cs`.

| Modelo | Decisões da implementação |
| --- | --- |
| Usuário | `IdentityUser` padrão. E-mail também é o nome de usuário. Identity cuida do hash da senha |
| `UserFinancialProfile` | Um perfil por usuário, garantido por índice único em `UserId`; inclui renda, horas, saldo, despesas e parcelas atuais |
| `FinancialGoal` | Nome, valor objetivo, acumulado, contribuição mensal e `DateOnly? TargetDate`; data é opcional |
| `PurchaseAnalysis` | Persiste valores calculados e decisão; acrescenta `TotalMonthlyCommitment`, `GoalId`, `GoalName` e navegação `Cooldown` ao modelo original |
| `CooldownPurchase` | Relação um-para-um com análise, prazo UTC, data de criação e exclusão em cascata quando a análise for removida |

Valores financeiros usam `decimal` no backend. IDs financeiros são inteiros; `UserId` é a string do Identity. Timestamps usam `DateTimeOffset` em UTC. `CreatedAt` e `UpdatedAt` são preenchidos conforme o modelo; não há `UpdatedAt` em todas as entidades.

As tabelas financeiras são `Profiles`, `Goals`, `Purchases` e `Cooldowns`, além das tabelas `AspNet*`. Impacto e decisão são persistidos como strings.

Cada análise é uma fotografia dos cálculos naquele momento. Alterações posteriores do perfil ou da meta não recalculam o histórico. `GoalName` e `GoalDelayDays` são preservados; `GoalId` não tem FK para a tabela de metas. Assim, excluir uma meta não apaga nem invalida a análise anterior.

Não há cópia completa do perfil dentro da análise: são armazenados os resultados calculados. Não presumir que é possível reconstruir todo o perfil histórico.

Metas e compras são listadas por ID decrescente. Não existe paginação neste MVP. Não há endpoint de edição ou exclusão de análises.

A migration inicial versionada é `20260917181039_InitialCreate`. `Program.cs` aplica `Database.MigrateAsync()` na inicialização; não usa `EnsureCreated()`.

## 5. Regras financeiras e decisões de negócio

### 5.1 Fórmulas e classificação

```text
FreeMoney = MonthlyNetIncome - FixedMonthlyExpenses - CurrentInstallmentsTotal
HourlyRate = MonthlyNetIncome / MonthlyWorkHours
WorkHoursCost = Price / HourlyRate
FreeMoneyPercentage = Price / FreeMoney * 100
InstallmentValue = Price / InstallmentCount
IncomeCommitmentPercentage = InstallmentValue / MonthlyNetIncome * 100
GoalDelayMonths = Price / MonthlyContribution
GoalDelayDays = GoalDelayMonths * 30
```

| Percentual do dinheiro livre | Enum | Texto da interface |
| --- | --- | --- |
| Até 10%, inclusive | `Low` | Baixo |
| Acima de 10%, até 25% | `Moderate` | Moderado |
| Acima de 25%, até 50% | `High` | Alto |
| Acima de 50% | `VeryHigh` | Muito alto |

A classificação usa o percentual antes do arredondamento. Os resultados numéricos são arredondados para duas casas com `MidpointRounding.AwayFromZero`.

### 5.2 Decisões necessárias que não estavam totalmente definidas no prompt

| Situação | Comportamento adotado e motivo |
| --- | --- |
| Dinheiro livre zero ou negativo | `FreeMoneyPercentage = null`, impacto `VeryHigh`, score 100; a interface mostra “Sem margem”. Evita divisão por zero e percentuais negativos enganosos |
| `ImpactScore` | Percentual limitado a 100, arredondado; o prompt pedia o campo, mas não definia sua fórmula. Não é probabilidade nem modelo de crédito |
| Contribuição da meta zero | `GoalDelayDays = null`; mantém o nome da meta e explica por que não é possível estimar o atraso |
| Nenhuma meta selecionada | `goalImpact = null` |
| Renda ou horas não positivas | Entrada rejeitada pela validação; o serviço também protege contra um perfil inválido |
| Compra à vista | `InstallmentCount = 1`. O valor da parcela no DTO equivale ao preço; não acrescenta nova parcela recorrente a `TotalMonthlyCommitment` |
| Compra parcelada | `TotalMonthlyCommitment = CurrentInstallmentsTotal + Price / InstallmentCount`, com arredondamento na saída |
| Juros e centavos | Não calcula juros. O valor de cada parcela é estimado; a UI informa que pode haver ajuste de centavos |
| Saldo atual | É armazenado, mas não participa da fórmula de dinheiro livre do prompt |
| Meta concluída ou data desejada | O atraso usa apenas preço e contribuição mensal. Saldo acumulado, valor objetivo e data desejada não entram nessa estimativa simplificada |
| Progresso da meta | Percentual mostrado é limitado a 100%; o valor acumulado pode ser maior que o objetivo |
| Comprar ou desistir | Registra somente a decisão. Não altera saldo, renda, parcelas atuais ou valor acumulado das metas |

Exemplo reproduzível, com todos os valores de entrada:

```text
Perfil: renda 5.000; horas 200; despesas 3.500; parcelas atuais 500
Meta: contribuição mensal 500
Compra: 3.499 em 10 parcelas

Dinheiro livre: 1.000
Valor da hora: 25
Horas de trabalho: 139,96
Percentual do dinheiro livre: 349,90%
Impacto: VeryHigh
Score: 100
Parcela: 349,90
Percentual da renda: 7,00%
Total mensal em parcelas: 849,90
Atraso estimado da meta: 209,94 dias
```

Os exemplos de 42%, 87 horas e 51 dias do prompt são ilustrativos. Eles não incluem os dados completos do perfil e da meta e não são uma resposta fixa esperada para qualquer compra de R$ 3.499.

### 5.3 Decisões e cooldown

```text
Pending
  ├─ purchase → Purchased
  ├─ cancel → Cancelled
  └─ cooldown → CoolingDown
                   ├─ antes do prazo: permanece em pausa
                   └─ depois do prazo:
                        ├─ purchase → Purchased
                        ├─ cancel → Cancelled
                        └─ cooldown → nova pausa
```

- Prazos aceitos no contrato: `hours` igual a 24, 48, 72 ou 168.
- O servidor define `CooldownUntil = UtcNow + hours`.
- A decisão continua `CoolingDown` após expirar; somente outra ação altera o estado. Não existe processamento em background.
- O bloqueio de mudança durante a pausa foi uma decisão da implementação. A API devolve 409 se tentarem decidir antes do prazo.
- `Purchased` e `Cancelled` são estados finais; uma nova tentativa de alteração retorna 409.
- Comprar ou cancelar remove o cooldown relacionado; renovar a pausa reaproveita o registro.
- O frontend atualiza a contagem enquanto a página está aberta e mostra a opção de revisão quando o prazo termina. O servidor é a autoridade sobre o prazo.
- Não há notificações, e-mails, pagamentos ou integração externa.

## 6. Contratos da API e autenticação

### 6.1 Endpoints atuais

| Método e caminho | Comportamento principal |
| --- | --- |
| `POST /api/auth/register` | Recebe `email`, `password`, `confirmPassword`; cria usuário e retorna sessão (200) |
| `POST /api/auth/login` | Recebe `email`, `password`; retorna sessão (200) |
| `GET /api/profile` | Perfil do usuário; 404 antes do onboarding |
| `POST /api/profile` | Cria perfil (201); 409 se já existir |
| `PUT /api/profile` | Atualiza perfil (200); 404 se ausente |
| `GET /api/goals` | Lista as metas do usuário |
| `GET /api/goals/{id}` | Detalha uma meta própria |
| `POST /api/goals` | Cria meta (201) |
| `PUT /api/goals/{id}` | Atualiza meta (200) |
| `DELETE /api/goals/{id}` | Exclui meta (204), preservando o histórico das análises |
| `POST /api/purchases/analyze` | Calcula e persiste análise (201); exige perfil; aceita meta própria opcional |
| `GET /api/purchases` | Lista análises do usuário |
| `GET /api/purchases/{id}` | Consulta a análise e o cooldown |
| `POST /api/purchases/{id}/purchase` | Registra `Purchased` e retorna análise (200) |
| `POST /api/purchases/{id}/cancel` | Registra `Cancelled` e retorna análise (200) |
| `POST /api/purchases/{id}/cooldown` | Recebe `{ "hours": 24 }`, registra pausa e retorna análise (200) |

A resposta de sessão é `{ token, expiresAt, email }`. O contrato principal de análise está integralmente no apêndice; a resposta atual também inclui `impactScore`, `totalMonthlyCommitment`, `createdAt`, `decision` e `cooldownUntil`. Campos condicionais podem ser `null`. Consulte `Contracts.cs` e `frontend/src/models/index.ts` juntos ao mudar contratos.

Validação inválida retorna 400 com título e erros por campo quando tratados pelo `ValidationFilter`. A validação de binding do ASP.NET também pode produzir 400. Sem autenticação válida: 401. Registro ausente ou pertencente a outro usuário: 404. Conflito de perfil/decisão ou análise sem perfil: 409. Excesso de requisições de autenticação: 429. Exceção inesperada: 500 com mensagem genérica e log no servidor.

### 6.2 Isolamento e sessão

- Todos os endpoints financeiros exigem JWT.
- Nenhum DTO aceita `UserId`. A API usa a claim do usuário autenticado e filtra todas as consultas por ela.
- Vincular uma meta de outro usuário a uma análise também retorna 404.
- JWT assinado com HMAC-SHA256, validade de 8 horas, validação de emissor, audiência, assinatura e expiração; tolerância de relógio de 30 segundos.
- Emissor e audiência padrão: `Fric`.
- O backend exige uma chave não vazia com pelo menos 32 bytes UTF-8.
- Senha entre 8 e 128 caracteres. Identity não exige maiúsculas, números ou símbolos adicionais nesta configuração. E-mail único, máximo 254 caracteres.
- Login bloqueia temporariamente a conta após 5 falhas, por 10 minutos.
- Endpoints de autenticação têm limite conjunto de 20 requisições por minuto por IP observado pela API.
- O frontend guarda a sessão em `sessionStorage`, chave `fric.session`. Axios adiciona Bearer; 401 fora de login/cadastro encerra a sessão local.
- Não há refresh token, recuperação de senha, confirmação por e-mail ou revogação no servidor. Sair remove a sessão do navegador; não revoga um JWT já emitido.

### 6.3 Limites de entrada

| Campo | Limite atual |
| --- | --- |
| Renda, preço e valor objetivo | De 0,01 até 1.000.000.000; até duas casas decimais |
| Saldo, despesas, parcelas atuais, acumulado e contribuição | De 0 até 1.000.000.000; até duas casas decimais |
| Horas mensais | De 0,01 até 744; até duas casas decimais |
| Parcelas | Inteiro de 1 a 360 na API; formulário parcelado usa 2 a 360 |
| Nome de meta | Não vazio; até 100 caracteres |
| Nome do produto | Não vazio; até 150 caracteres |
| Data desejada | Opcional, `YYYY-MM-DD` na API; não há regra de exigir data futura |
| Meta selecionada | ID positivo, existente e pertencente ao usuário |

Esses limites são decisões do MVP e estão centralizados nos validadores. Valores monetários mascarados devem ser enviados como números, nunca como strings formatadas em reais.

## 7. Frontend, rotas e experiência

| Rota | Tela / arquivo em `frontend/src/pages/` |
| --- | --- |
| `/login`, `/register` | Login e cadastro — `Auth.tsx` |
| `/onboarding/:step` | Cinco perguntas e resumo na etapa 6 — `Profile.tsx` |
| `/` | Home — `Home.tsx` |
| `/profile` | Edição do perfil — `Profile.tsx` |
| `/settings` | E-mail da conta e saída — `Settings.tsx` |
| `/goals` | Lista e progresso — `Goals.tsx` |
| `/goals/new`, `/goals/:id/edit` | Criar, editar e excluir meta — `Goals.tsx` |
| `/analyze` | Nova análise — `Purchases.tsx` |
| `/purchases/:id/result` | Resultado — `Purchases.tsx` |
| `/purchases/:id` | Detalhes históricos — `Purchases.tsx` |
| `/purchases/:id/decision` | Escolha do próximo passo — `Purchases.tsx` |
| `/purchases/:id/wait` | Escolha do prazo e confirmação — `Purchases.tsx` |
| `/purchases/:id/buy` | Confirmação de compra — `Purchases.tsx` |
| `/purchases/:id/cancel` | Confirmação de desistência — `Purchases.tsx` |
| `/purchases/:id/cooldown` | Contagem e revisão da pausa — `Purchases.tsx` |
| `/purchases/:id/success` | Sucesso da decisão — `Purchases.tsx` |
| `/history` | Histórico — `Purchases.tsx` |

`App.tsx` declara as rotas e guardas. `AuthProvider` carrega o perfil; ausência de perfil direciona ao onboarding. O rascunho do onboarding passa no estado da navegação (`location.state.draft`); somente a confirmação final grava na API. Acesso a uma etapa posterior sem rascunho volta à primeira.

Estado compartilhado usa Context apenas para autenticação/perfil, e estado local nas telas. `useResource` trata carregamento, falha, nova tentativa e cancelamento de requisição. Não há Redux nem uma biblioteca adicional de cache.

`components/ui.tsx` concentra os elementos reutilizados: botão com estado de envio, campo/label/erro, entrada monetária, cards, cabeçalho, badges/barra de impacto, ícones SVG simples, feedback e estados vazios/carregamento. A navegação inferior fica em `layouts/AppLayout.tsx`, com Início, Metas, Histórico e Perfil.

React Hook Form valida no `onChange`; submit é desabilitado durante envio ou formulário inválido. As máscaras monetárias interpretam dígitos como centavos, exibem BRL e mantêm número no formulário. Formatação usa `Intl` em `pt-BR`. Datas das listas usam dia/mês/ano; o campo de data nativo pode variar visualmente conforme navegador e sistema operacional.

Design: minimalista, fintech, jovem, confiável, mobile first; bastante espaço, cards arredondados, sombras leves e poucos elementos por tela. Conteúdo principal atual limitado a 560 px, com inputs e CTAs de pelo menos 54 px. Inter é servida localmente. A paleta completa, a hierarquia tipográfica pretendida e as mensagens originais estão no apêndice. Alguns textos e tamanhos da implementação foram adaptados à composição das telas.

Não criar gráficos na Home, dashboard desktop complexo, `window.alert` ou `window.confirm`. Vermelho identifica impacto muito alto ou erro, nunca um julgamento moral.

## 8. Começar em uma nova máquina

### 8.1 Clonar e preparar

É necessário ter acesso ao repositório privado e autenticação Git do próprio desenvolvedor. Credenciais da máquina anterior não acompanham o projeto.

```sh
git clone https://github.com/GabrielSRodriguesBR/Fric.git
cd Fric
git status --short --branch
```

Para execução local: Git, .NET SDK 8.0.424 e Node.js 24 com npm. Node 22.12+ também é compatível com a configuração do frontend. `global.json` usa `latestPatch`: um SDK 10 isolado não satisfaz a seleção; instale a versão 8.0.424 ou patch compatível da mesma feature band.

Para execução exclusivamente em containers, Docker com Compose é suficiente; as imagens fornecem SDK .NET e Node. É possível gerar a chave com outro gerador criptográfico se Node não estiver instalado no host.

Na raiz, gere `.env` uma vez. O comando não sobrescreve um arquivo existente:

```sh
node -e "const fs=require('fs'); if(fs.existsSync('.env') === false) fs.writeFileSync('.env','JWT_KEY='+require('crypto').randomBytes(48).toString('base64')+'\n')"
```

`.env.example` contém apenas um placeholder, não uma chave pronta. O Compose lê `.env` automaticamente; o ASP.NET iniciado via terminal não lê esse arquivo por conta própria.

### 8.2 Backend local — PowerShell

Na raiz do clone:

```powershell
$env:Jwt__Key = (Get-Content .env | Where-Object { $_ -like 'JWT_KEY=*' }) -replace '^JWT_KEY=', ''
dotnet restore Fric.sln
dotnet tool restore
dotnet build Fric.sln
dotnet run --project src/Fric.Api
```

### 8.3 Backend local — Bash (Linux/macOS)

Na raiz do clone, após gerar o `.env` no formato indicado:

```bash
export Jwt__Key="$(sed -n 's/^JWT_KEY=//p' .env | tr -d '\r')"
dotnet restore Fric.sln
dotnet tool restore
dotnet build Fric.sln
dotnet run --project src/Fric.Api
```

O perfil HTTP de `launchSettings.json` usa ambiente Development e porta 5080. Migrations são aplicadas automaticamente e o diretório do banco é criado. Depois de gerar uma nova migration, compile antes de executar com `--no-build`; a assembly antiga ainda não contém a migration nova.

### 8.4 Frontend local — segundo terminal

```sh
cd frontend
npm ci
npm run dev
```

| Serviço | URL |
| --- | --- |
| Interface | http://localhost:5173 (ou http://127.0.0.1:5173) |
| API | http://localhost:5080/api |
| Swagger em Development | http://localhost:5080/swagger |

Em PowerShell com restrição de execução de scripts, os equivalentes `npm.cmd ci` e `npm.cmd run dev` podem ser usados.

Crie a própria conta pela interface; não há usuário seed nem login de demonstração versionado. Complete o perfil antes da primeira análise.

### 8.5 Docker

Na raiz, com `.env` configurado e portas 5173 e 5080 livres:

```sh
docker compose config --quiet
docker compose up --build -d
docker compose ps
docker compose logs --tail=100 backend frontend
```

- Há apenas dois containers: backend e frontend. SQLite fica no backend.
- O backend executa como usuário `app`; o frontend usa Nginx sem root.
- Ambos escutam internamente em 8080. As portas externas são 5080 e 5173, vinculadas a `127.0.0.1`.
- O frontend usa fallback de SPA para permitir abrir diretamente uma rota React e proxy `/api/` para `http://backend:8080`.
- O banco fica em `/app/data/fric.db`, no volume lógico `fric-data`; o nome real recebe o prefixo do projeto Compose.
- O ambiente do backend é Production, portanto Swagger não é exposto nesse modo.
- A configuração entregue é local. Não há domínio, HTTPS público, hospedagem externa ou pipeline de deploy configurado.

Para parar mantendo os dados:

```sh
docker compose down
```

`docker compose down --volumes` remove o volume e os dados. Não usar como rotina de reinício ou solução para problemas de migration.

Não executar Compose e servidores locais simultaneamente nas mesmas portas. `depends_on` define ordem de inicialização, mas não representa uma verificação de prontidão da API.

## 9. Configuração, migrations e portabilidade dos dados

### 9.1 Configuração efetiva

| Configuração | Valor / origem |
| --- | --- |
| `Jwt__Key` | Obrigatório no ambiente do backend; no Compose vem de `JWT_KEY` do `.env` |
| `Jwt__Issuer`, `Jwt__Audience` | Opcionais para sobrescrever `Fric` de `appsettings.json` |
| `ConnectionStrings__Default` | Opcional; padrão `Data Source=data/fric.db`; Compose define o caminho absoluto em `/app/data` |
| `ASPNETCORE_ENVIRONMENT` | Development pelo perfil local; Production no Compose |
| Porta da API local | `Properties/launchSettings.json`, 5080 |
| Proxy e porta do frontend | `frontend/vite.config.ts`, 5173 → 5080 |

Use variáveis no ambiente, não credenciais no código. Não executar comandos que imprimam a chave em logs ou no chat.

### 9.2 Migrations explícitas

A partir da raiz, depois de carregar `Jwt__Key` como na seção 8:

PowerShell:

```powershell
dotnet tool restore
New-Item -ItemType Directory -Force src/Fric.Api/data | Out-Null
$env:ConnectionStrings__Default = "Data Source=$PWD/src/Fric.Api/data/fric.db"
dotnet ef database update --project src/Fric.Infrastructure --startup-project src/Fric.Api
```

Bash:

```bash
dotnet tool restore
mkdir -p src/Fric.Api/data
export ConnectionStrings__Default="Data Source=$PWD/src/Fric.Api/data/fric.db"
dotnet ef database update --project src/Fric.Infrastructure --startup-project src/Fric.Api
```

Para uma mudança de modelo solicitada:

```sh
dotnet ef migrations add NomeDaAlteracao --project src/Fric.Infrastructure --startup-project src/Fric.Api --output-dir Persistence/Migrations
dotnet build Fric.sln
```

Revise e versione a migration, o Designer e o ModelSnapshot gerados. Não editar migrations já utilizadas para simular uma evolução de schema. Configure o caminho absoluto ao executar EF na raiz: a factory usa caminho relativo por padrão e poderia criar outro banco em `data/` da raiz.

### 9.3 O que o clone contém

O repositório contém fontes, configurações sem segredos, lockfile npm, migrations e documentação. Não contém `.env`, arquivos SQLite, volume Docker, `node_modules`, `bin`, `obj`, `dist`, `.vs` ou `.local`.

Um clone começa sem contas ou dados. Para continuar com dados existentes, transfira um backup separado e restaure-o no banco local ou no volume correto. Pare o backend antes de copiar um banco SQLite, ou utilize um mecanismo de backup consistente; não copiar somente o `.db` enquanto houver escritas/WAL ativo.

Gerar outra chave JWT para um novo ambiente é esperado; tokens antigos deixam de ser válidos sob essa chave. Isso não altera as senhas armazenadas pelo Identity.

## 10. Validação e limites conhecidos

### 10.1 Evidência da implementação inicial

Na implementação inicial, foram executados e concluídos:

- Build .NET sem erros e build de produção do frontend com TypeScript.
- Verificação HTTP de cadastro/login, CRUD de perfil/metas, cálculos, limites de impacto e denominadores zero.
- Tentativas de acessar/alterar dados ou vincular metas de outro usuário.
- Compra, desistência, pausa antes/depois da expiração e preservação do histórico após excluir meta.
- Fluxo completo no navegador, incluindo cinco etapas, meta, parcelamento, resultado, decisões, perfil, logout/login e recarregamento.
- Inspeção nas larguras 375, 390, 430 e 1280 px, sem rolagem horizontal na Home verificada.
- Build e execução de ambos os containers, proxy da API, fallback de SPA e persistência depois de reiniciar o backend.

Isso é um registro histórico, não uma garantia de execução na nova máquina. Os scripts e screenshots usados ficaram em `.local/`, ignorada pelo Git. Não há suíte de testes, projeto de testes, Playwright ou CI versionados. Não presumir que esses utilitários estejam disponíveis no clone.

### 10.2 Verificação ao continuar

Para alterações de código, execute os checks proporcionais:

```sh
dotnet build Fric.sln
npm --prefix frontend ci
npm --prefix frontend run build
git diff --check
```

Se dependências não mudaram e já estão instaladas, não é necessário repetir `npm ci`. Para mudança apenas documental, valide links, exemplos, coerência com o código e diff, sem recompilar a aplicação inteira.

Checklist funcional para mudanças nas áreas correspondentes:

1. Criar conta e entrar; usuário sem perfil deve ir ao onboarding.
2. Concluir cinco etapas e conferir dinheiro livre na Home.
3. Criar/editar meta e analisar compra à vista e parcelada, com e sem meta.
4. Conferir limites exatos 10%, 25% e 50%, e valores imediatamente acima.
5. Conferir dinheiro livre zero/negativo, contribuição zero e valores inválidos.
6. Registrar cada decisão em uma análise própria; repetir ação final deve falhar.
7. Conferir que pausa ativa impede mudança e que pausa encerrada permite revisão.
8. Conferir histórico depois de editar perfil/meta ou excluir meta.
9. Usar duas contas para verificar isolamento de GET, PUT, DELETE e ações de compra.
10. Verificar as larguras mobile e, se houver mudanças de infraestrutura, persistência e rotas diretas no Docker.

Para validar término de uma pausa sem esperar horas, use somente banco/ambiente descartável controlado. Não alterar datas de dados reais do usuário.

### 10.3 Limites atuais para orientar futuras alterações

- Não há paginação, idempotência, token de concorrência ou proteção otimista para atualizações simultâneas de decisões. O bloqueio de estados ocorre no serviço após leitura do registro.
- O limite de autenticação usa o IP percebido pela API. Atrás do Nginx atual, vários usuários podem compartilhar essa identificação; não há configuração de forwarded headers na API.
- JWT fica acessível ao JavaScript da sessão; não há cookie HttpOnly, refresh ou revogação. Preservar o cuidado com XSS.
- A contagem exibida depende do relógio do navegador, mas a aceitação de ações depende do relógio UTC do servidor.
- As migrations rodam no startup e o Compose não possui healthchecks.
- Não há CI/CD ou publicação web pública. Enviar fontes ao GitHub não hospeda esta aplicação .NET.
- Estes pontos descrevem o estado atual; não são autorização para implementar funcionalidades adicionais.

## 11. Procedimento de continuidade e manutenção

1. Leia o pedido atual e identifique a menor alteração que o satisfaz.
2. Preserve arquivos e alterações locais do usuário. Não assumir que o diretório está limpo.
3. Para regra financeira, comece por `PurchaseImpactService`, contratos e validadores.
4. Para schema, altere entidades/contexto e gere migration; para contrato, atualize também os modelos e consumidores do frontend.
5. Para uma tela, mantenha a operação em sua rota própria, use os componentes existentes e preserve estados de carregamento, erro, vazio e sucesso.
6. Mantenha a verificação de propriedade de registros inclusive em novos endpoints e referências a metas.
7. Não adicionar dependências, abstrações, notificações ou integrações sem necessidade no pedido.
8. Verifique o fluxo afetado e descreva sucintamente o resultado e eventuais limitações.
9. Atualize este guia quando mudar uma decisão, comando, contrato ou comportamento documentado. Preserve o apêndice como registro do prompt original.
10. Faça commit/push quando solicitado ou autorizado no contexto da tarefa. Não usar force push para resolver divergências.

O repositório privado existente é `GabrielSRodriguesBR/Fric`. Em uma nova máquina, use a autenticação Git do desenvolvedor; não procurar nem depender de credenciais e scripts da máquina anterior. Antes do envio, confira branch, remoto, diff e arquivos ignorados. Não commitar bancos, tokens, senhas, chaves ou arquivos locais de verificação.

## 12. Problemas comuns na primeira execução

| Sintoma | Verificação / ação |
| --- | --- |
| SDK compatível não encontrado | Conferir `dotnet --list-sdks` e a versão/rollForward de `global.json` |
| “Configure Jwt__Key...” | Gerar `.env` e carregar a variável no mesmo terminal que inicia o backend |
| Login/cadastro falha por conexão | Verificar API em 5080, frontend em 5173 e proxy Vite/Nginx |
| HTTP 404 em `/api/profile` após cadastro | É esperado enquanto não houver perfil; concluir onboarding |
| HTTP 401 em endpoint financeiro | Entrar novamente; conferir Bearer, expiração e chave do ambiente |
| HTTP 409 ao decidir durante pausa | Respeitar `cooldownUntil`; não é falha de comunicação |
| HTTP 429 no login | Aguardar a janela de um minuto; bloqueio de conta após falhas tem prazo distinto de dez minutos |
| Banco sem tabelas após gerar migration | Recompilar e executar a migration; evitar `--no-build` com binário antigo |
| Dados parecem ter desaparecido | Conferir caminho do SQLite e projeto/volume Compose; local e Docker usam bancos separados |
| Porta em uso | Encerrar somente o processo conhecido do projeto ou escolher configuração de portas consistente |
| Swagger indisponível no Docker | É esperado em Production; usar ambiente local Development para Swagger |
| Clone não traz os dados anteriores | Restaurar backup separado ou criar nova conta; Git versiona fontes, não o banco |
| UI funciona em dev mas não em servidor estático genérico | O frontend exige proxy `/api` e fallback de SPA como no Nginx versionado |

## Apêndice — Prompt inicial integral

O texto a seguir é a especificação original fornecida pelo usuário, preservada sem cortes. As ordens de iniciar/criar a solução descrevem o trabalho inicial, já realizado. Para retomar o projeto, use a implementação existente e o pedido atual. Os exemplos ilustrativos não substituem as fórmulas ou o contrato efetivo do código.

<details>
<summary>Expandir prompt original completo (46 seções)</summary>

Você é um desenvolvedor sênior full-stack responsável por criar o MVP de um Micro-SaaS chamado **Fric.**

O Fric. ajuda pessoas a entenderem o impacto financeiro de uma compra antes de realizá-la.

A proposta não é proibir compras, mas fornecer contexto para uma decisão consciente.

Priorize:

* simplicidade;
* baixo custo;
* código limpo;
* poucas dependências;
* boa experiência mobile;
* implementação rápida;
* baixo consumo de tokens;
* arquitetura simples;
* facilidade de evolução futura.

Não implemente funcionalidades além das descritas neste documento.

---

# 1. Stack

## Backend

* .NET 8
* ASP.NET Core Web API
* Entity Framework Core
* SQLite
* FluentValidation
* JWT
* ASP.NET Core Identity
* Swagger / OpenAPI

## Frontend

* React
* TypeScript
* Vite
* Tailwind CSS
* React Router
* React Hook Form
* Axios

## Infraestrutura

* Docker
* Docker Compose

Não utilizar:

* microservices;
* CQRS;
* MediatR;
* Redis;
* RabbitMQ;
* Kubernetes;
* Redux;
* bibliotecas grandes de UI;
* abstrações desnecessárias.

---

# 2. Arquitetura

Backend:

```text
src/
  Fric.Api/
  Fric.Core/
  Fric.Infrastructure/
```

Responsabilidades:

### Fric.Api

* Controllers
* autenticação
* configuração
* endpoints
* middleware

### Fric.Core

* entidades
* DTOs
* interfaces
* validações
* regras de negócio
* serviços

### Fric.Infrastructure

* EF Core
* SQLite
* Identity
* repositories
* persistência

Frontend:

```text
frontend/
  src/
    components/
    layouts/
    pages/
    services/
    models/
    hooks/
    utils/
```

Evite criar abstrações sem necessidade real.

---

# 3. Direção visual

O design deve seguir o estilo visual já definido para o Fric.:

**minimalista + fintech + jovem + confiável + mobile-first.**

A interface deve transmitir:

> controle financeiro sem julgamento.

Não deve parecer:

* banco tradicional;
* planilha financeira;
* aplicativo corporativo;
* aplicativo gamer;
* interface excessivamente colorida.

Use:

* muito espaço em branco;
* cards;
* cantos arredondados;
* sombras leves;
* bordas discretas;
* ícones simples;
* hierarquia visual clara;
* textos curtos;
* telas com poucas decisões por vez.

---

# 4. Paleta

```text
Primary
#0F3D3E

Primary Hover
#092F30

Mint
#5EE6B0

Light Mint
#B8F2D2

Background
#F7F9F8

Card
#FFFFFF

Text
#18201F

Secondary Text
#64706D

Border
#DCE4E1

Success
#22C55E

Moderate
#F59E0B

High
#F97316

Very High
#EF4444
```

Use vermelho apenas para impacto financeiro realmente elevado ou erros.

Não usar vermelho para indicar que uma compra é moralmente errada.

---

# 5. Tipografia

Utilizar:

```text
Inter
```

Fallback:

```css
font-family: Inter, system-ui, sans-serif;
```

Hierarquia aproximada:

```text
Título principal:
32px / 700

Título de página:
24px / 700

Valores financeiros grandes:
32-40px / 700

Texto:
16px / 400

Texto secundário:
14px / 400

Labels:
14px / 500
```

---

# 6. Identidade

Nome:

```text
Fric.
```

A marca deve ser curta e discreta.

Pode usar um símbolo abstrato relacionado a:

* pausa;
* decisão;
* equilíbrio;
* reflexão;
* movimento interrompido.

Não criar logo excessivamente complexo.

---

# 7. Mobile First

O MVP deve ser desenvolvido **mobile first**.

Considerar inicialmente largura:

```text
375px
390px
430px
```

Depois adaptar para tablet e desktop.

No desktop, limitar o conteúdo principal aproximadamente a:

```text
480px - 600px
```

Não transformar a versão desktop em dashboard complexo.

A experiência principal deve continuar parecendo um aplicativo mobile.

---

# 8. Navegação

Cada operação importante deve possuir sua própria tela.

Não criar formulários gigantes ou diversas operações na mesma página.

Fluxo principal:

```text
Login
  ↓
Onboarding financeiro
  ↓
Home
  ↓
Nova análise
  ↓
Resultado da análise
  ↓
Decisão
```

Operações complementares devem possuir telas próprias:

```text
Perfil financeiro
Metas
Nova meta
Editar meta
Histórico
Detalhes da compra
Cooldown
Configurações
```

---

# 9. Entidades

## UserFinancialProfile

```text
Id
UserId
MonthlyNetIncome
MonthlyWorkHours
CurrentBalance
FixedMonthlyExpenses
CurrentInstallmentsTotal
CreatedAt
UpdatedAt
```

## FinancialGoal

```text
Id
UserId
Name
TargetAmount
CurrentAmount
MonthlyContribution
TargetDate
CreatedAt
UpdatedAt
```

## PurchaseAnalysis

```text
Id
UserId
ProductName
Price
InstallmentCount
InstallmentValue
ImpactScore
ImpactLevel
WorkHoursCost
FreeMoneyPercentage
IncomeCommitmentPercentage
GoalDelayDays
CreatedAt
Decision
```

Decision:

```text
Pending
Purchased
Cancelled
CoolingDown
```

## CooldownPurchase

```text
Id
PurchaseAnalysisId
CooldownUntil
CreatedAt
```

---

# 10. Regras financeiras

## Dinheiro livre

```text
FreeMoney =
MonthlyNetIncome
- FixedMonthlyExpenses
- CurrentInstallmentsTotal
```

Para cálculos percentuais, impedir divisão por zero e valores inválidos.

---

# 11. Valor da hora

```text
HourlyRate =
MonthlyNetIncome / MonthlyWorkHours
```

---

# 12. Compra em horas trabalhadas

```text
WorkHoursCost =
PurchasePrice / HourlyRate
```

Exemplo:

```text
R$ 3.499

87 horas de trabalho
```

---

# 13. Impacto da compra

```text
FreeMoneyPercentage =
PurchasePrice / FreeMoney * 100
```

Classificação inicial:

```text
0% até 10%
Low

>10% até 25%
Moderate

>25% até 50%
High

>50%
VeryHigh
```

Centralizar essa lógica em:

```text
PurchaseImpactService
```

Nenhuma regra financeira relevante deve ficar dentro de Controllers.

---

# 14. Parcelamento

Quando:

```text
InstallmentCount > 1
```

Calcular:

```text
InstallmentValue =
Price / InstallmentCount
```

Também calcular:

```text
IncomeCommitmentPercentage =
InstallmentValue / MonthlyNetIncome * 100
```

E:

```text
TotalMonthlyCommitment =
CurrentInstallmentsTotal + InstallmentValue
```

Mostrar:

* número de parcelas;
* valor da parcela;
* valor total;
* percentual da renda comprometida pela nova parcela;
* total mensal comprometido após a compra.

---

# 15. Impacto em metas

Quando o usuário selecionar uma meta:

```text
GoalDelayMonths =
Price / MonthlyContribution
```

```text
GoalDelayDays =
GoalDelayMonths * 30
```

Essa é apenas uma estimativa simplificada para o MVP.

Tratar:

```text
MonthlyContribution <= 0
```

sem gerar erro.

---

# 16. Cooldown

Permitir:

```text
24 horas
48 horas
72 horas
7 dias
```

Ao iniciar:

```text
Decision = CoolingDown
```

Salvar:

```text
CooldownUntil
```

Não implementar background worker.

Não enviar push.

Não enviar e-mail.

Quando o usuário acessar novamente e o prazo já tiver terminado, mostrar a opção de revisar a decisão.

---

# 17. Máscaras de input

Todos os inputs financeiros devem possuir máscara adequada.

## Valores monetários

Exemplo:

```text
R$ 3.499,00
```

Internamente enviar para API como número decimal:

```text
3499.00
```

Aplicar máscara em:

```text
renda mensal
saldo
despesas fixas
parcelamentos
preço
valor da meta
valor acumulado
contribuição mensal
```

---

## Horas

Aceitar apenas números válidos.

Exemplo:

```text
176
```

---

## Parcelas

Aceitar apenas inteiro positivo.

Exemplo:

```text
12
```

---

## Datas

Mostrar no frontend:

```text
dd/MM/yyyy
```

Utilizar formato adequado para comunicação com API.

---

## Percentuais

Percentuais são calculados pelo sistema.

Não solicitar ao usuário quando puderem ser derivados.

---

# 18. Validação dos formulários

Usar React Hook Form.

Mostrar erros imediatamente abaixo do campo.

Exemplo:

```text
Preço

[R$ 0,00]

Informe um valor maior que zero.
```

Evitar alerts JavaScript.

Desabilitar botão de submit enquanto o formulário estiver inválido ou enviando.

---

# 19. Telas

## Login

Campos:

```text
E-mail
Senha
```

Ações:

```text
Entrar
Criar conta
```

---

## Cadastro

Campos:

```text
E-mail
Senha
Confirmar senha
```

---

## Onboarding financeiro

Não colocar todos os campos em uma única tela.

Criar etapas separadas.

### Tela 1

```text
Qual é sua renda líquida mensal?
```

### Tela 2

```text
Quantas horas você trabalha por mês?
```

### Tela 3

```text
Quanto você possui disponível atualmente?
```

### Tela 4

```text
Quanto você possui em despesas fixas por mês?
```

### Tela 5

```text
Quanto já está comprometido com parcelas?
```

### Tela final

Resumo:

```text
Renda
Despesas
Parcelamentos
Dinheiro livre estimado
```

Botão:

```text
COMEÇAR
```

---

# 20. Home

Interface simples.

Mostrar:

```text
Olá

Dinheiro livre estimado
R$ X

Renda
R$ X

Despesas
R$ X

Parcelamentos
R$ X
```

CTA principal:

```text
ANALISAR UMA COMPRA
```

Abaixo:

```text
Metas
Histórico
Perfil financeiro
```

Não criar gráficos inicialmente.

---

# 21. Nova análise

Tela exclusiva.

Campos:

```text
O que você quer comprar?

Produto

Preço

Como pretende pagar?
```

Opções:

```text
À vista
Parcelado
```

Se parcelado:

```text
Número de parcelas
```

Opcional:

```text
Essa compra afeta alguma meta?
```

Selecionar meta existente.

CTA:

```text
ANALISAR COMPRA
```

---

# 22. Resultado

Tela exclusiva.

Exibir em destaque:

```text
PlayStation 5

R$ 3.499
```

Depois:

```text
Impacto no seu orçamento
```

Barra visual:

```text
Low
Moderate
High
Very High
```

Exemplo:

```text
ALTO
```

Mostrar cards separados:

```text
42%
do seu dinheiro livre
```

```text
87 horas
de trabalho
```

```text
R$ 349,90
por mês durante 10 meses
```

```text
Sua meta de viagem pode atrasar
aproximadamente 51 dias
```

---

# 23. Decisão

Não colocar todas as operações diretamente dentro da tela de análise.

Mostrar CTAs:

```text
ESPERAR

COMPRAR MESMO ASSIM

DESISTIR DA COMPRA
```

Cada ação deve levar para sua própria tela de confirmação.

---

# 24. Tela Esperar

Mostrar:

```text
Quanto tempo você quer esperar?
```

Opções:

```text
24 horas
48 horas
72 horas
7 dias
```

CTA:

```text
INICIAR PAUSA
```

Depois exibir tela de sucesso:

```text
Compra pausada.

Você poderá revisar essa decisão em:

1 dia e 23 horas
```

---

# 25. Tela Comprar

Mostrar:

```text
Você decidiu continuar com esta compra.
```

Resumo:

```text
Produto
Preço
Impacto
Parcelamento
```

CTA:

```text
CONFIRMAR DECISÃO
```

O sistema NÃO realiza o pagamento.

Apenas registra a decisão.

---

# 26. Tela Desistir

Mostrar:

```text
Você decidiu não realizar esta compra.
```

Em destaque:

```text
R$ 3.499 preservados
```

E:

```text
87 horas de trabalho preservadas
```

CTA:

```text
CONFIRMAR
```

---

# 27. Histórico

Lista mobile.

Cada item:

```text
PlayStation 5

R$ 3.499

Impacto alto

Esperando

12/09/2026
```

Ao tocar:

```text
/purchases/{id}
```

---

# 28. Detalhes da compra

Mostrar:

```text
Produto
Preço
Data
Impacto
Horas de trabalho
Percentual do dinheiro livre
Parcelamento
Meta impactada
Decisão
```

---

# 29. Metas

Tela própria.

Card:

```text
Viagem

R$ 4.200 / R$ 8.000

52%
```

CTA:

```text
NOVA META
```

---

# 30. Nova meta

Tela separada.

Campos:

```text
Nome

Valor objetivo

Quanto já possui

Quanto pretende guardar por mês

Data desejada
```

---

# 31. Editar perfil financeiro

Tela própria.

Campos:

```text
Renda líquida mensal

Horas trabalhadas

Saldo atual

Despesas fixas

Parcelamentos atuais
```

Todos os campos financeiros devem utilizar máscara.

---

# 32. Endpoints

## Auth

```text
POST /api/auth/register
POST /api/auth/login
```

## Profile

```text
GET /api/profile
POST /api/profile
PUT /api/profile
```

## Goals

```text
GET /api/goals
GET /api/goals/{id}
POST /api/goals
PUT /api/goals/{id}
DELETE /api/goals/{id}
```

## Purchases

```text
POST /api/purchases/analyze

GET /api/purchases

GET /api/purchases/{id}

POST /api/purchases/{id}/purchase

POST /api/purchases/{id}/cancel

POST /api/purchases/{id}/cooldown
```

---

# 33. Endpoint principal

```text
POST /api/purchases/analyze
```

Request:

```json
{
  "productName": "PlayStation 5",
  "price": 3499,
  "installmentCount": 10,
  "goalId": 1
}
```

Response:

```json
{
  "id": 10,
  "productName": "PlayStation 5",
  "price": 3499,
  "impactLevel": "High",
  "freeMoneyPercentage": 42,
  "workHoursCost": 87,
  "incomeCommitmentPercentage": 7,
  "installment": {
    "count": 10,
    "value": 349.9
  },
  "goalImpact": {
    "goalName": "Viagem",
    "estimatedDelayDays": 51
  }
}
```

---

# 34. Segurança

Todos os endpoints financeiros devem exigir JWT.

Nunca aceitar:

```text
UserId
```

enviado pelo frontend.

Obter o usuário autenticado pelo JWT.

Cada usuário pode consultar e alterar apenas seus próprios registros.

---

# 35. Persistência

Usar:

```text
SQLite
```

Criar migrations pelo EF Core.

Banco deve persistir através de volume Docker.

---

# 36. Docker

Criar:

```text
Dockerfile backend
Dockerfile frontend
docker-compose.yml
```

Containers:

```text
frontend
backend
```

Não adicionar banco separado.

SQLite pertence ao backend e deve utilizar volume persistente.

---

# 37. Responsividade

Desenvolver CSS/Tailwind nesta ordem:

```text
mobile
tablet
desktop
```

Evitar escrever desktop primeiro para depois adaptar.

Botões principais devem ter altura confortável para toque:

```text
48px ou mais
```

Inputs:

```text
48px ou mais
```

CTA principal deve ocupar praticamente toda a largura disponível no mobile.

---

# 38. Componentes compartilhados

Criar somente componentes realmente reutilizados.

Exemplos:

```text
Button
Input
CurrencyInput
Card
PageHeader
ImpactBadge
ImpactBar
MoneyDisplay
LoadingButton
BottomNavigation
```

Não criar sistema de componentes excessivamente abstrato.

---

# 39. Bottom Navigation

Após onboarding, usar navegação inferior mobile com:

```text
Home

Metas

Histórico

Perfil
```

Manter no máximo quatro opções.

---

# 40. UX

Não usar:

```text
window.alert
window.confirm
```

Criar feedback visual na própria interface.

Para carregamento:

```text
spinner discreto
skeleton quando necessário
```

Para sucesso:

```text
mensagem inline
ou toast simples
```

Para erro:

```text
mensagem amigável
```

---

# 41. Tom de comunicação

O Fric. nunca deve julgar o usuário.

Evitar:

```text
Você não deveria comprar isso.

Essa compra é irresponsável.

Você está gastando demais.
```

Preferir:

```text
Essa compra possui impacto alto no seu orçamento atual.

Ela consumiria 42% do seu dinheiro livre.

Esperar um pouco pode ajudar você a decidir com mais clareza.
```

A decisão final sempre pertence ao usuário.

---

# 42. README

Criar README curto contendo somente:

```text
Stack

Pré-requisitos

Como rodar localmente

Como rodar com Docker

Como executar migrations

URLs frontend/backend
```

Não gerar documentação extensa.

---

# 43. Ordem de implementação

Implementar nesta ordem:

```text
1. Solution backend

2. Entidades e EF Core

3. SQLite

4. Identity + JWT

5. PurchaseImpactService

6. Endpoints

7. Frontend

8. Design system básico

9. Máscaras

10. Autenticação frontend

11. Onboarding

12. Home

13. Nova análise

14. Resultado

15. Telas de decisão

16. Metas

17. Histórico

18. Perfil

19. Docker

20. README
```

---

# 44. Regras para economizar tokens

Durante o desenvolvimento:

* não explique conceitos;
* não apresente alternativas;
* não peça decisões técnicas;
* escolha sempre a solução mais simples;
* não gere testes inicialmente;
* não crie funcionalidades futuras;
* não crie comentários óbvios;
* não gere documentação extensa;
* não repita código que já foi entregue;
* quando alterar um arquivo, envie somente o arquivo necessário;
* não reescreva arquivos sem necessidade;
* evite introduções longas;
* responda com código e instruções objetivas;
* não implemente funcionalidades não solicitadas.

Se encontrar uma decisão não especificada:

> escolha a implementação mais simples compatível com a arquitetura.

---

# 45. Fora do MVP

Não implementar agora:

```text
Open Finance
IA generativa
extensão Chrome
notificações push
e-mails
gateway de pagamento
assinatura paga
integração com lojas
leitura automática de produtos
OCR
price tracking
machine learning
social login
tema dark
PWA
aplicativo nativo
```

Estruture o código de maneira que essas funcionalidades possam ser adicionadas futuramente, mas não crie abstrações antecipadas para elas.

---

# 46. Objetivo final

Ao terminar, o usuário deve conseguir executar o seguinte fluxo:

```text
Criar conta
↓
Configurar situação financeira
↓
Criar uma meta opcional
↓
Informar uma compra
↓
Ver impacto financeiro
↓
Ver preço em horas trabalhadas
↓
Ver impacto no dinheiro livre
↓
Ver impacto do parcelamento
↓
Ver impacto na meta
↓
Escolher comprar, desistir ou esperar
↓
Consultar a decisão posteriormente
```

Esse fluxo precisa estar totalmente funcional antes de qualquer funcionalidade adicional.

Comece criando a solução e implementando o backend mínimo funcional.

Não explique o plano antes de começar.

Execute.

</details>
