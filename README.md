# Payment API - Teste Técnico Node.js

API REST desenvolvida em NestJS para gerenciamento do ciclo de vida de cobranças de um sistema financeiro, com integração específica para processamento de pagamentos via PIX e Cartão de Crédito através do Mercado Pago.

## Arquitetura

Este projeto segue os princípios da **Clean Architecture**, organizando o código em camadas bem definidas:

- **Domain**: Entidades, enums, interfaces de repositório e serviços de domínio
- **Application**: Casos de uso (use cases) que orquestram a lógica de negócio
- **Infrastructure**: Implementações concretas (repositórios TypeORM, serviços externos, Temporal.io)
- **Presentation**: Controllers, DTOs e configurações da API REST

## Tecnologias

- **NestJS** - Framework Node.js progressivo
- **TypeORM** - ORM para PostgreSQL
- **PostgreSQL** - Banco de dados relacional
- **Temporal.io** - Orquestração de workflows (opcional)
- **Swagger** - Documentação automática da API
- **Jest** - Framework de testes
- **Docker** - Containerização

## Pré-requisitos

- Node.js 20+
- PostgreSQL 15+
- npm ou yarn
- Docker e Docker Compose (opcional)

## Instalação

### Opção 1: Instalação Local (Sem Docker)

#### Pré-requisitos
- Node.js 20+
- PostgreSQL 15+ (rodando localmente)
- npm ou yarn

#### Passos

1. **Clone o repositório:**
```bash
git clone <repository-url>
cd teste-capitani-node
```

2. **Instale as dependências:**
```bash
npm install
```

3. **Configure as variáveis de ambiente:**
```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=payments_db

# Application Configuration
PORT=3000
NODE_ENV=development
DB_SYNCHRONIZE=true

# Mercado Pago Configuration
MERCADO_PAGO_ACCESS_TOKEN=seu_access_token_aqui
MERCADO_PAGO_BASE_URL=https://api.mercadopago.com
MERCADO_PAGO_NOTIFICATION_URL=http://localhost:3000/api/webhook/mercado-pago

# Temporal.io (Opcional - deixe vazio para usar processamento direto)
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
```

4. **Certifique-se de que o PostgreSQL está rodando:**
```bash
# Verifique se o PostgreSQL está ativo
psql -U postgres -c "SELECT version();"
```

5. **Execute as migrações (se necessário):**
```bash
npm run migration:run
```

6. **Inicie o servidor:**
```bash
npm run start:dev
```

A API estará disponível em `http://localhost:3000`

#### Usando Temporal.io (Opcional)

Se você quiser usar Temporal.io para workflows duráveis:

1. **Instale e inicie o Temporal Server:**
   - Siga a [documentação oficial do Temporal](https://docs.temporal.io/server/quick-install)
   - Ou use Docker: `docker run -p 7233:7233 temporalio/auto-setup:latest`

2. **Configure o `.env`:**
```env
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
```

3. **Inicie o Worker do Temporal (em um terminal separado):**
```bash
npm run start:temporal-worker
```

4. **Agora os pagamentos com CREDIT_CARD usarão Temporal.io automaticamente!**

### Opção 2: Docker Compose (Recomendado)

#### Pré-requisitos
- Docker e Docker Compose instalados

#### Passos

1. **Configure o arquivo `.env`:**
```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações (veja exemplo acima).

2. **Inicie todos os serviços:**
```bash
docker-compose up -d
```

Isso iniciará:
- PostgreSQL (porta 5432)
- Temporal Server (porta 7233 para gRPC, 8088 para UI)
- API NestJS (porta 3000)

3. **Verifique se os serviços estão rodando:**
```bash
docker-compose ps
```

Todos os serviços devem estar com status `Up (healthy)`.

4. **Acesse a API:**
- API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api/docs`
- Temporal UI: `http://localhost:8088`

#### Usando Temporal.io com Docker

O Temporal Server já está configurado no `docker-compose.yml`. Para usar workflows:

1. **Inicie o Worker do Temporal (em um terminal separado, fora do Docker):**
```bash
npm run start:temporal-worker
```

**Nota**: O worker precisa rodar localmente porque precisa acessar o código TypeScript compilado e os serviços do NestJS.

2. **Verifique se o worker está conectado:**
Você deve ver no console:
```
[Temporal Worker] Conectando ao Temporal Server: temporal:7233
[Temporal Worker] Worker criado e aguardando workflows...
```

3. **Agora os pagamentos com CREDIT_CARD usarão Temporal.io automaticamente!**

#### Parar os serviços Docker:
```bash
docker-compose down
```

#### Ver logs:
```bash
docker-compose logs -f

docker-compose logs -f app
docker-compose logs -f temporal
docker-compose logs -f postgres
```

## Documentação da API

Após iniciar o servidor, acesse a documentação Swagger em:
- **Swagger UI**: http://localhost:3000/api/docs

## 🔌 Endpoints

### 1. Criar Pagamento
```http
POST /api/payment
Content-Type: application/json

{
  "cpf": "12345678909",
  "description": "Pagamento de serviços",
  "amount": 100.50,
  "paymentMethod": "PIX"
}
```

**Resposta:**
```json
{
  "id": "uuid",
  "cpf": "12345678909",
  "description": "Pagamento de serviços",
  "amount": 100.50,
  "paymentMethod": "PIX",
  "status": "PENDING",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 2. Atualizar Pagamento
```http
PUT /api/payment/{id}
Content-Type: application/json

{
  "status": "PAID"
}
```

**Importante**: 
- Apenas o campo `status` pode ser enviado no body
- Apenas pagamentos com status `PENDING` podem ser atualizados
- Outros campos (id, cpf, description, amount, etc.) **não podem** ser atualizados
- Campos extras serão rejeitados com erro 400

### 3. Buscar Pagamento por ID
```http
GET /api/payment/{id}
```

### 4. Listar Pagamentos
```http
GET /api/payment?cpf=12345678909&paymentMethod=PIX&status=PENDING
```

**Query Parameters:**
- `cpf` (opcional): Filtrar por CPF
- `paymentMethod` (opcional): Filtrar por método (PIX ou CREDIT_CARD)
- `status` (opcional): Filtrar por status (PENDING, PAID, FAIL)

### 5. Webhook Mercado Pago
```http
POST /api/webhook/mercado-pago
Content-Type: application/json
```

Este endpoint recebe notificações do Mercado Pago para atualizar o status dos pagamentos automaticamente.

## Processamento de Pagamentos

### Pagamentos via PIX

Quando `paymentMethod` for `PIX`:
- O sistema cria o registro no banco de dados com status `PENDING`
- Não há integração externa necessária nesta etapa inicial

### Pagamentos via Cartão de Crédito

Quando `paymentMethod` for `CREDIT_CARD`:
- O sistema cria o registro no banco com status `PENDING`
- Integra automaticamente com a API do Mercado Pago
- Cria uma preferência de pagamento no Checkout do Mercado Pago
- Retorna `preferenceId` e `initPoint` para redirecionamento
- O status é atualizado via webhook quando o pagamento é processado

## Validações Robustas

A API implementa um **sistema completo de validações** seguindo padrões bancários e financeiros modernos:

### Validações Implementadas

- **CPF**: 
  - Algoritmo oficial da Receita Federal (Portaria RFB nº 1540/2015)
  - Validação de dígitos verificadores
  - Aceita com ou sem formatação (123.456.789-09 ou 12345678909)
  - Rejeita CPFs inválidos conhecidos

- **Valores Monetários**:
  - Baseado em padrões bancários (ISO 4217, Banco Central)
  - Limite mínimo: R$ 0,01 (1 centavo)
  - Limite máximo: R$ 999.999.999,99
  - Precisão: 2 casas decimais (centavos)
  - Proteção contra problemas de precisão de ponto flutuante

- **Descrição**: 
  - Entre 3 e 255 caracteres
  - Validação de caracteres permitidos
  - Suporte a acentuação (português)

- **Método de Pagamento**: Apenas PIX ou CREDIT_CARD
- **Status**: Apenas PENDING, PAID ou FAIL

### Sistema de Validação

- **Validadores customizados** reutilizáveis (`@IsValidCPF`, `@IsValidMonetaryAmount`)
- **Pipes de transformação** para normalização automática
- **Validação em múltiplas camadas** (DTO, Use Case, Domain)
- **Mensagens de erro claras e informativas**
- **Testes unitários completos** para todos os validadores

## Testes

Execute os testes unitários:
```bash
npm test
```

Execute com cobertura:
```bash
npm run test:cov
```

Execute testes em modo watch:
```bash
npm run test:watch
```

## Workflows Temporal.io

O projeto implementa **Temporal.io** para orquestrar workflows duráveis de pagamento com cartão de crédito. Os workflows garantem:

- **Processamento durável e resiliente**: Se o servidor cair, o workflow continua de onde parou
- **Retry automático**: Falhas são tratadas automaticamente
- **Persistência do estado**: Estado do workflow é salvo no banco
- **Rastreabilidade completa**: Histórico completo de execuções na Temporal UI
- **Polling + Webhook**: Redundância para garantir atualização de status

### Como Funciona

1. **Criação de Pagamento**: Quando um pagamento com `CREDIT_CARD` é criado:
   - Se `TEMPORAL_ADDRESS` estiver configurado → Usa Temporal.io
   - Se não estiver configurado → Usa processamento direto (fallback)

2. **Workflow Temporal**:
   - Cria preferência no Mercado Pago
   - Aguarda callback via polling (10s, max 30min)
   - Atualiza status quando webhook chega
   - Persiste estado mesmo em caso de queda

3. **Temporal UI**: Acesse `http://localhost:8088` para:
   - Ver workflows em execução
   - Ver histórico completo
   - Ver logs detalhados
   - Fazer retry manual

### Configuração Passo a Passo

#### 1. Com Docker (Mais Fácil)

O Temporal Server já está configurado no `docker-compose.yml`:

```bash
# 1. Inicie os serviços
docker-compose up -d

# 2. Configure o .env
TEMPORAL_ADDRESS=temporal:7233  # Para Docker
# ou
TEMPORAL_ADDRESS=localhost:7233  # Se worker rodar localmente

# 3. Inicie o worker (em terminal separado)
npm run start:temporal-worker
```

#### 2. Sem Docker

```bash
# 1. Instale Temporal Server
# Siga: https://docs.temporal.io/server/quick-install
# Ou use Docker apenas para Temporal:
docker run -d -p 7233:7233 -p 8088:8088 temporalio/auto-setup:latest

# 2. Configure o .env
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default

# 3. Inicie o worker
npm run start:temporal-worker
```

### Verificando se Está Funcionando

1. **Verifique o Temporal Server:**
```bash
# Com Docker
docker-compose ps temporal

# Ou acesse a UI
open http://localhost:8088
```

2. **Verifique o Worker:**
Você deve ver no console:
```
[Temporal Worker] Conectando ao Temporal Server: localhost:7233
[Temporal Worker] Worker criado e aguardando workflows...
```

3. **Crie um pagamento com CREDIT_CARD:**
```bash
curl -X POST http://localhost:3000/api/payment \
  -H "Content-Type: application/json" \
  -d '{
    "cpf": "12345678909",
    "description": "Teste Temporal",
    "amount": 100.50,
    "paymentMethod": "CREDIT_CARD"
  }'
```

4. **Verifique no Temporal UI:**
- Acesse `http://localhost:8088`
- Procure por workflows com ID `payment-{paymentId}`
- Veja o histórico completo de execução

### Fallback Automático

Se o Temporal.io não estiver disponível, o sistema automaticamente usa processamento direto. A API continua funcionando normalmente, apenas sem os benefícios de durabilidade do Temporal.

## Segurança

- Validação de entrada em todos os endpoints
- Sanitização de dados
- CORS configurável
- Variáveis de ambiente para credenciais sensíveis
- Validação de CPF com algoritmo oficial

## Estrutura do Projeto

```
src/
├── domain/                 # Camada de domínio
│   ├── entities/          # Entidades de negócio
│   ├── enums/             # Enumerações
│   ├── repositories/      # Interfaces de repositório
│   └── services/          # Serviços de domínio
├── application/           # Camada de aplicação
│   └── use-cases/        # Casos de uso
├── infrastructure/        # Camada de infraestrutura
│   ├── database/         # TypeORM, entidades, repositórios
│   ├── external/         # Integrações externas (Mercado Pago)
│   └── temporal/         # Workflows e activities
├── presentation/          # Camada de apresentação
│   ├── controllers/      # Controllers REST
│   └── dto/              # Data Transfer Objects
├── shared/                # Código compartilhado
│   ├── validators/       # Validadores customizados (CPF, valores)
│   ├── pipes/            # Pipes de transformação
│   └── utils/            # Utilitários (formatação, etc.)
└── payment/              # Módulo principal
```

## Variáveis de Ambiente

Consulte o arquivo `.env.example` para todas as variáveis necessárias:

- **Database**: Configurações do PostgreSQL
- **Mercado Pago**: Token de acesso e URLs de callback
- **Application**: Porta, ambiente, CORS
- **Temporal**: Configurações do Temporal.io (opcional)

## Scripts Disponíveis

- `npm run start` - Inicia o servidor em produção
- `npm run start:dev` - Inicia em modo desenvolvimento com hot-reload
- `npm run build` - Compila o projeto TypeScript
- `npm test` - Executa testes unitários
- `npm run test:cov` - Executa testes com cobertura
- `npm run lint` - Executa o linter
- `npm run format` - Formata o código com Prettier
- `npm run migration:generate` - Gera nova migração
- `npm run migration:run` - Executa migrações pendentes

## Contribuindo

1. Crie uma branch para sua feature
2. Faça commit das alterações
3. Abra um Pull Request


## Autor

Desenvolvido como teste técnico para vaga de desenvolvedor Node.js.

---

**Nota**: Este projeto foi desenvolvido seguindo as melhores práticas de Clean Architecture, SOLID e padrões de design modernos para APIs REST.

