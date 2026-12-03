# BusinessCore

**Gestão integrada, inteligência financeira e decisões orientadas por dados.**

BusinessCore é uma aplicação web (SaaS multiempresa) que reúne vendas, estoque, compras, despesas e fluxo de caixa em um só lugar. O objetivo é responder à pergunta que planilhas e sistemas isolados não respondem: **quanto a empresa realmente lucra, e onde.**

> **Status:** MVP em desenvolvimento. As funcionalidades abaixo estão implementadas e compilam, mas ainda faltam testes de integração e a primeira validação de ponta a ponta. Veja o [roadmap](#roadmap).

---

## Sumário

- [BusinessCore](#businesscore)
  - [Sumário](#sumário)
  - [Funcionalidades](#funcionalidades)
  - [Stack](#stack)
  - [Estrutura do repositório](#estrutura-do-repositório)
  - [Como rodar](#como-rodar)
    - [Pré-requisitos](#pré-requisitos)
    - [1. Backend](#1-backend)
    - [2. Frontend](#2-frontend)
    - [3. Primeiro acesso](#3-primeiro-acesso)
  - [Perfis de acesso](#perfis-de-acesso)
  - [API](#api)
  - [Decisões de projeto](#decisões-de-projeto)
  - [Testes](#testes)
  - [Roadmap](#roadmap)
  - [Referências de mercado](#referências-de-mercado)
  - [Licença](#licença)

---

## Funcionalidades

| Área | O que faz |
|---|---|
| **Resultado (dashboard)** | Faturamento, lucro bruto, resultado líquido, margem, saldo em caixa, contas a pagar e a receber, lucro por produto, filtro por período |
| **Produtos e serviços** | Cadastro, edição, custo, preço, margem calculada, estoque mínimo, histórico de alterações de preço |
| **Estoque** | Baixa automática nas vendas, entrada de mercadoria, ajustes, histórico de movimentações |
| **Vendas** | Vários itens, desconto, forma de pagamento, parcelamento, cancelamento com estorno de estoque e de parcelas |
| **Compras** | Entrada no estoque, **custo médio ponderado** e geração automática da conta a pagar |
| **Financeiro** | Contas a pagar e a receber, baixa, despesas parceladas, extrato de caixa e previsão mensal |
| **Clientes e fornecedores** | Cadastro de contatos |
| **DRE** | Demonstrativo de resultado por período, exportável para Excel (CSV) e PDF (impressão) |
| **Alertas** | Estoque baixo, venda abaixo do custo, contas vencidas, queda de faturamento |
| **Simulador de preço** | Preço recomendado a partir do custo, impostos, taxas, custos operacionais e margem desejada |
| **Equipe e auditoria** | Perfis de acesso por rota e registro de todas as alterações |

---

## Stack

**Frontend:** React 18 · Vite · TypeScript · Tailwind CSS · Recharts

**Backend:** Node.js · Express · TypeScript · JWT · Zod · bcryptjs

**Banco de dados:** MongoDB 7 (Mongoose), em *replica set* para suportar transações

**Infraestrutura:** Docker Compose · Vitest

---

## Estrutura do repositório

```text
businesscore/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/         # cadastro, login e equipe
│   │   │   ├── products/     # produtos, estoque, histórico de preços
│   │   │   ├── sales/        # vendas, cancelamento, contas a receber
│   │   │   ├── purchases/    # compras e custo médio
│   │   │   ├── expenses/     # despesas e contas a pagar
│   │   │   ├── registry/     # clientes e fornecedores
│   │   │   └── reports/      # dashboard, DRE, fluxo de caixa, alertas, preços
│   │   ├── shared/           # modelos, autenticação, dinheiro, precificação
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   └── docker-compose.yml
└── frontend/
    └── src/
        ├── pages/            # Dashboard, Products, Sales, Finance, Reports...
        ├── api.ts
        └── App.tsx
```

---

## Como rodar

### Pré-requisitos

- Node.js 20 ou superior
- Docker e Docker Compose

### 1. Backend

```bash
cd backend
docker compose up -d        # MongoDB em replica set
cp .env.example .env
npm install
npm run dev                 # API em http://localhost:3333
```

Variáveis de ambiente (`.env`):

| Variável | Descrição | Exemplo |
|---|---|---|
| `MONGO_URI` | Conexão com o MongoDB (precisa de `replicaSet`) | `mongodb://localhost:27017/businesscore?replicaSet=rs0` |
| `JWT_SECRET` | Segredo de assinatura dos tokens. **Troque em produção.** | `um-segredo-longo-e-aleatorio` |
| `PORT` | Porta da API | `3333` |

> As vendas e compras usam transações do MongoDB. Sem *replica set*, essas operações falham.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

O Vite encaminha as chamadas `/api` para `localhost:3333`, então não é preciso configurar CORS em desenvolvimento.

### 3. Primeiro acesso

Abra o frontend e use **"Ainda não tenho conta"** para criar a empresa e o usuário dono. Depois, cadastre produtos, registre compras e vendas.

---

## Perfis de acesso

| Perfil | Pode |
|---|---|
| **Vendedor** (`staff`) | Registrar vendas, consultar produtos e histórico |
| **Gerente** (`manager`) | Tudo do vendedor, mais produtos, compras, cadastros, despesas, contas, cancelamentos e relatórios |
| **Dono** (`owner`) | Tudo do gerente, mais criar acessos da equipe e consultar a auditoria |

As permissões são aplicadas na API; o menu apenas esconde as telas que o perfil não usa.

---

## API

Todas as rotas, exceto `auth`, exigem `Authorization: Bearer <token>`. Os valores monetários trafegam em **centavos**.

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | Criar empresa e entrar |
| POST | `/api/auth/users` | Criar gerente ou vendedor (dono) |
| GET/POST/PUT | `/api/products` | Produtos e serviços |
| POST | `/api/products/:id/stock` | Entrada ou ajuste de estoque |
| GET/POST | `/api/sales` | Vendas |
| POST | `/api/sales/:id/cancel` | Cancelar venda |
| GET | `/api/sales/receivables` | Contas a receber |
| POST | `/api/sales/receivables/:id/pay` | Dar baixa em recebível |
| GET/POST | `/api/expenses` · `POST /:id/pay` | Despesas e contas a pagar |
| GET/POST | `/api/purchases` | Compras |
| GET/POST/PUT | `/api/customers` · `/api/suppliers` | Clientes e fornecedores |
| GET | `/api/reports/dashboard` | Indicadores do período (`?from=&to=`) |
| GET | `/api/reports/profitability/products` | Rentabilidade por produto |
| GET | `/api/reports/dre` | Demonstrativo de resultado |
| GET | `/api/reports/cashflow` | Extrato e previsão de caixa |
| GET | `/api/reports/alerts` | Alertas |
| POST | `/api/reports/price` | Simulador de preço |
| GET | `/api/audit` | Auditoria (dono) |

---

## Decisões de projeto

- **Dinheiro em centavos inteiros.** Evita erros de ponto flutuante. Parcelas somam exatamente o total.
- **Histórico imutável.** Cada item vendido guarda o preço e o custo do momento da venda; mudar o preço depois não altera resultados passados.
- **Venda é uma transação única.** Itens, baixa de estoque, movimentação e recebíveis são gravados juntos ou nenhum é.
- **Competência separada de caixa.** O faturamento e o DRE seguem as vendas; o saldo em caixa só considera o que foi efetivamente pago ou recebido.
- **Compras não são despesa no DRE.** O custo da mercadoria aparece quando ela é vendida, evitando contar o mesmo gasto duas vezes.
- **Isolamento por empresa.** O `companyId` vem sempre do token, nunca do corpo da requisição.
- **Proteção contra duplicidade.** Vendas aceitam uma chave de idempotência.
- **Projeções identificadas.** A previsão de caixa é apresentada separada dos valores realizados.

---

## Testes

```bash
cd backend
npm test
```

Hoje há testes unitários para a divisão de parcelas e o cálculo de preço. Testes de integração das vendas e compras estão no roadmap.

---

## Roadmap

**Próximos passos**
- [ ] Testes de integração (vendas, compras, cancelamentos)
- [ ] Tela de auditoria
- [ ] Vínculo entre vendas e cadastro de clientes, com histórico por cliente
- [ ] Exportação nativa em `.xlsx` e `.pdf`
- [ ] Previsões financeiras baseadas em histórico

**Futuro**
- [ ] Assistente financeiro com IA
- [ ] Filiais e múltiplas empresas por usuário
- [ ] Planos SaaS e cobrança
- [ ] Integrações bancárias, fiscais e com e-commerce
- [ ] Aplicativo mobile
- [ ] Backups periódicos e adequação à LGPD

---

## Referências de mercado

Bling, Conta Azul, Omie e Granatum serviram de referência funcional. O BusinessCore busca uma experiência mais direta e centrada na compreensão da rentabilidade.

## Licença

MIT