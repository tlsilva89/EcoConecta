# EcoConecta

Plataforma web que conecta moradores a catadores e cooperativas para a coleta de
materiais recicláveis na porta de casa.

O morador informa o que tem para descartar e escolhe o dia e o período da retirada.
A solicitação vai para um mural aberto aos coletores da região, que a assumem e a
concluem pelo próprio celular. Depois da coleta, o morador avalia o atendimento — e
essa reputação, somada ao cadastro verificado do coletor (foto, documento e veículo),
é o que dá segurança para receber alguém em casa.

A aplicação atende três perfis:

- **Residente** — agenda coletas, acompanha o status e avalia o coletor.
- **Coletor** — catador autônomo ou cooperativa; vê o mural, aceita e conclui coletas.
- **Admin Voluntário** — audita a operação, verifica cadastros de coletores e gerencia contas.

---

## Stacks

### Backend

| Item | Escolha |
|---|---|
| Linguagem / runtime | C# · .NET 10 |
| Arquitetura | Web API no padrão MVC (Controllers → Services → Repositories) |
| Banco de dados | PostgreSQL 16 |
| Acesso a dados | **Dapper** + Npgsql, com SQL escrito à mão (sem ORM e sem Migrations) |
| Hash de senhas | **Argon2id** (`Isopoh.Cryptography.Argon2`) |
| Autenticação | JWT Bearer (`Microsoft.AspNetCore.Authentication.JwtBearer`) |
| Documentação | OpenAPI (`Microsoft.AspNetCore.OpenApi`) |

### Frontend

| Item | Escolha |
|---|---|
| Framework | React 19 + TypeScript |
| Build | Vite 8 |
| Estilização | Tailwind CSS v4 (plugin `@tailwindcss/vite`) |
| Ícones | `react-icons` |
| Roteamento | `react-router-dom` |
| Notificações | `sonner` (toasts) |
| HTTP | Axios |

### Infraestrutura local

Docker Compose sobe um PostgreSQL 16 que já aplica o schema e a carga inicial na
primeira execução.

---

## Detalhes técnicos

### Organização do código

```
EcoConecta/
├── db/
│   ├── 01-schema.sql              # DDL completo, executado na 1ª subida do container
│   └── 02-seed.sql                # Catálogo de materiais recicláveis
├── docker-compose.yml             # PostgreSQL 16 exposto na porta 5433
│
├── backend/EcoConecta.Api/
│   ├── Controllers/               # Endpoints HTTP e autorização por perfil
│   ├── Models/
│   │   ├── Entities/              # Espelho das tabelas
│   │   └── Dtos/                  # Contratos de request/response + validações
│   ├── Services/                  # Regras de negócio
│   ├── Repositories/              # Queries Dapper
│   └── Infrastructure/            # Argon2, JWT, conexão, middleware de erros
│
└── frontend/src/
    ├── core/
    │   ├── config/environment.ts  # Configuração central (URL da API, chaves, timeouts)
    │   ├── components/            # Button, Input, Avatar, ColetaCard, ConfirmDialog…
    │   ├── layout/                # AppLayout, AuthLayout, NotificationBell
    │   ├── shared/                # Máscaras, formatadores, AuthContext, ThemeContext
    │   ├── models/                # Tipagens TypeScript dos contratos da API
    │   └── services/              # httpClient (Axios) e serviços por domínio
    ├── pages/                     # Telas agrupadas por perfil
    └── routes/                    # Guards de rota
```

**Sem `.env` no frontend.** Toda a configuração de ambiente vive em
`src/core/config/environment.ts`, e é dele que os serviços leem a `API_BASE_URL`.

**Sem arquivos `.svg` estáticos.** Todos os ícones vêm de `react-icons`; o favicon é um
data URI declarado no `index.html`.

### Banco de dados

Não há Migrations: o schema é versionado em `db/01-schema.sql` e aplicado pelo Docker.

| Tabela | Papel |
|---|---|
| `users` | Os três perfis na mesma tabela, com os campos de confiança do coletor |
| `materials` | Catálogo de recicláveis (ícone, cor, instruções de preparo) |
| `coletas` | Solicitações, com snapshot do endereço de retirada |
| `coletamaterials` | Relação N:N entre coleta e materiais |
| `coletastatushistory` | Trilha de auditoria de toda mudança de status |
| `ratings` | Avaliação do coletor, uma por coleta |
| `notifications` | Notificações in-app |

Parte das regras é garantida pelo próprio PostgreSQL, e não só pela aplicação:

- `CITEXT UNIQUE` no e-mail, com `CHECK (email = LOWER(email))`.
- `CHECK` constraints que impedem estados incoerentes — uma coleta `EmAndamento` sem
  coletor, ou `Concluida` sem data de conclusão, simplesmente não podem existir.
- Trigger que recalcula a média de avaliações do coletor a cada nota recebida.
- Trigger que mantém o `updatedat` de `users` e `coletas`.
- Sequence dedicada gerando o código público da coleta (`ECO-1000`, `ECO-1001`…), o que
  elimina qualquer risco de colisão entre instâncias da API.

### Segurança

- **Argon2id** para a senha e também para a resposta da pergunta secreta. Nenhuma das
  duas trafega ou é armazenada em texto plano.
- A resposta secreta é normalizada antes do hash (caixa, acentos e espaços extras), então
  `" Escola São José "` e `escola sao jose` são equivalentes na recuperação.
- O JWT carrega id, e-mail e perfil nas claims; a autorização por perfil é aplicada nos
  controllers e o escopo de dados é imposto nos services — nunca confiando em filtros
  que chegam do cliente.
- Login e recuperação devolvem mensagens genéricas, para não permitir descobrir quais
  e-mails existem na base.
- CPF/CNPJ sempre sai mascarado da API.
- Erros de negócio viram `ProblemDetails` com o status correto (409 para e-mail duplicado,
  409 para disputa de aceite, 403 para acesso indevido).

### Permissões por perfil

| Ação | Residente | Coletor | Admin Voluntário |
|---|:---:|:---:|:---:|
| Criar coleta | ✅ | — | — |
| Ver as próprias coletas | ✅ | ✅ | ✅ (todas) |
| Ver o mural de pendentes | — | ✅ | — |
| Aceitar coleta | — | ✅ | — |
| Concluir coleta | — | ✅ (só as suas) | — |
| Cancelar coleta | ✅ (só antes do aceite) | — | — |
| Avaliar coletor | ✅ | — | — |
| Listar usuários | — | — | ✅ |
| Verificar / desativar contas | — | — | ✅ |

### Aceite exclusivo

Dois coletores podem clicar em "Aceitar" no mesmo segundo. O aceite acontece dentro de
uma transação, com `SELECT ... FOR UPDATE` na linha seguido de um `UPDATE` condicional
(`WHERE status = 'Pendente' AND coletorid IS NULL`). Quem chega em segundo recebe
**409 Conflict** e a interface recarrega o mural — nunca há viagem perdida.

### Principais endpoints

| Método | Rota | Acesso |
|---|---|---|
| `GET` | `/api/health` | público |
| `GET` | `/api/auth/options` | público |
| `POST` | `/api/auth/register` | público |
| `POST` | `/api/auth/login` | público |
| `POST` | `/api/auth/secret-question` | público |
| `POST` | `/api/auth/recover-password` | público |
| `POST` | `/api/auth/change-password` | autenticado |
| `GET` | `/api/materiais` | público |
| `GET` `PUT` | `/api/users/me` | autenticado |
| `GET` | `/api/users` | Admin |
| `PATCH` | `/api/users/{id}/verificacao` | Admin |
| `PATCH` | `/api/users/{id}/ativacao` | Admin |
| `GET` | `/api/coletas` | autenticado (escopo pelo perfil) |
| `POST` | `/api/coletas` | Residente |
| `GET` | `/api/coletas/mural` | Coletor |
| `GET` | `/api/coletas/{id}` | autenticado |
| `POST` | `/api/coletas/{id}/aceitar` | Coletor |
| `POST` | `/api/coletas/{id}/concluir` | Coletor |
| `POST` | `/api/coletas/{id}/cancelar` | Residente |
| `POST` | `/api/coletas/{id}/avaliar` | Residente |
| `GET` | `/api/dashboard/{residente\|coletor\|admin}` | perfil correspondente |
| `GET` | `/api/notificacoes` | autenticado |
| `POST` | `/api/notificacoes/marcar-lidas` | autenticado |

### Interface

- Mobile-first, com sidebar fixa no desktop e menu em gaveta no celular.
- Tema claro e escuro, seguindo a preferência do sistema e alternável pelo usuário.
- Busca com debounce, paginação, estados vazios com orientação e skeletons no carregamento.
- Formulário de cadastro em 3 etapas, com CEP preenchendo o endereço automaticamente
  (ViaCEP) e máscaras de telefone, CPF/CNPJ e placa.
- Acessibilidade: foco visível, `aria-current` na navegação, erros de campo anunciados
  por `role="alert"` e respeito a `prefers-reduced-motion`.

---

## Fluxo da aplicação

### Arquitetura

```mermaid
flowchart LR
    subgraph Cliente["Navegador"]
        UI["React 19 + Vite<br/>Tailwind v4"]
    end

    subgraph API[".NET 10 Web API"]
        C["Controllers<br/>autorização por perfil"]
        S["Services<br/>regras de negócio"]
        R["Repositories<br/>Dapper"]
    end

    DB[("PostgreSQL 16<br/>constraints + triggers")]

    UI -->|"HTTPS · JSON<br/>JWT Bearer"| C
    C --> S
    S --> R
    R -->|SQL| DB
```

### Jornada completa

```mermaid
sequenceDiagram
    actor M as Residente
    participant A as EcoConecta
    actor C as Coletor
    actor V as Admin Voluntário

    V->>A: Verifica o cadastro do coletor
    A-->>C: Selo de verificado liberado

    M->>A: Agenda coleta (materiais, volume, data e período)
    A-->>C: Notifica os coletores da região
    Note over A: Status: Pendente

    C->>A: Abre o mural e aceita a coleta
    Note over A: Status: Em andamento<br/>sai do mural dos demais
    A-->>M: "Coletor a caminho" + foto, veículo e placa

    C->>M: Retira o material no endereço
    C->>A: Marca como concluída (peso opcional)
    Note over A: Status: Concluída

    A-->>M: Convida a avaliar
    M->>A: Envia nota de 1 a 5 e comentário
    A-->>C: Atualiza a reputação
```

### Ciclo de vida de uma coleta

```mermaid
stateDiagram-v2
    [*] --> Pendente: residente agenda

    Pendente --> EmAndamento: coletor aceita<br/>(exclusivo, transacional)
    Pendente --> Cancelada: residente desiste

    EmAndamento --> Concluida: material recolhido

    Concluida --> [*]
    Cancelada --> [*]

    note right of Pendente
        Visível no mural.
        Só aqui o residente
        pode cancelar.
    end note

    note right of Concluida
        Habilita a avaliação
        do coletor.
    end note
```

### Onboarding e recuperação de acesso

```mermaid
flowchart TD
    Start(["Acessa a plataforma"]) --> HasAccount{"Já tem conta?"}

    HasAccount -->|Não| Role["Escolhe o perfil:<br/>Residente · Coletor · Admin"]
    Role --> Data["Dados pessoais e endereço"]
    Data --> IsCol{"É coletor?"}
    IsCol -->|Sim| Trust["Foto, documento<br/>e veículo/placa"]
    IsCol -->|Não| Sec
    Trust --> Sec["Senha + pergunta secreta"]
    Sec --> Home

    HasAccount -->|Sim| Login["E-mail e senha"]
    Login --> Forgot{"Esqueceu a senha?"}
    Forgot -->|Não| Home["Painel do perfil"]
    Forgot -->|Sim| Q["Informa o e-mail<br/>e responde a pergunta secreta"]
    Q --> New["Cadastra nova senha"]
    New --> Login
```

A recuperação de senha não depende de envio de e-mail: o usuário informa o endereço,
responde à pergunta secreta escolhida no cadastro e define a nova senha.

---

## Como rodar localmente

### Pré-requisitos

- [Docker](https://docs.docker.com/get-docker/) com Docker Compose
- [.NET SDK 10](https://dotnet.microsoft.com/download)
- [Node.js](https://nodejs.org/) 20 ou superior

### 1. Banco de dados

Na raiz do projeto:

```bash
docker compose up -d
```

O container `ecoconecta-db` sobe na porta **5433** e aplica `db/01-schema.sql` e
`db/02-seed.sql` automaticamente na primeira execução.

Para conferir se está pronto:

```bash
docker compose ps
```

### 2. Backend

```bash
cd backend/EcoConecta.Api
dotnet run
```

A API fica em **http://localhost:5164**.

- Health check: <http://localhost:5164/api/health>
- OpenAPI (ambiente de desenvolvimento): <http://localhost:5164/openapi/v1.json>

### 3. Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A aplicação abre em **http://localhost:5173**.

### Primeiros passos na aplicação

1. Acesse <http://localhost:5173> e clique em **Fazer novo cadastro**.
2. Crie uma conta de **Residente** e agende uma coleta.
3. Saia e crie uma conta de **Coletor** (exige foto, documento e veículo). Abra o
   **Mural de coletas**, aceite a solicitação e marque como concluída.
4. Volte à conta do residente para avaliar o atendimento.
5. Opcionalmente, crie um **Admin Voluntário** para ver o painel de auditoria e
   conceder o selo de verificado ao coletor.

### Comandos úteis

```bash
# Recriar o banco do zero (apaga todos os dados)
docker compose down -v && docker compose up -d

# Build de produção do frontend
cd frontend && npm run build

# Compilar o backend sem executar
cd backend/EcoConecta.Api && dotnet build
```

### Configuração

| Onde | O que ajustar |
|---|---|
| `backend/EcoConecta.Api/appsettings.json` | String de conexão, chave e expiração do JWT, origens liberadas no CORS |
| `frontend/src/core/config/environment.ts` | `API_BASE_URL` e demais parâmetros do cliente |
| `docker-compose.yml` | Porta e credenciais do PostgreSQL |

> A chave JWT e as credenciais do banco vêm preenchidas para que o projeto rode com um
> único comando. **Troque as duas antes de publicar a aplicação em qualquer ambiente.**
