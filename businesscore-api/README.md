# BusinessCore — API (fase 1 do MVP)

## Rodar
```bash
docker compose up -d          # MongoDB em replica set (necessário p/ transações)
cp .env.example .env && npm install && npm run dev
```

## Rotas (JWT em `Authorization: Bearer ...`)
- `POST /api/auth/register` · `POST /api/auth/login`
- `GET/POST /api/products` · `PUT /api/products/:id` · `POST /api/products/:id/stock`
- `GET/POST /api/sales` · `POST /api/sales/:id/cancel` · `POST /api/sales/receivables/:id/pay`
- `GET/POST /api/expenses` · `POST /api/expenses/:id/pay`
- `GET /api/reports/dashboard?from=&to=` · `GET /api/reports/profitability/products`

## Decisões
- Valores em **centavos inteiros**; parcelas somam exatamente o total.
- Item da venda guarda **snapshot** de preço e custo (histórico imutável).
- Venda = transação única: itens, baixa de estoque, movimentação, recebíveis.
- Faturamento/DRE (competência) separado de saldo de caixa (pago/recebido).
- `companyId` vem sempre do JWT: isolamento multiempresa.
- `idempotencyKey` evita venda duplicada.

## Próximos passos
Telas de clientes/fornecedores e compras, auditoria, perfis nas rotas, testes, DRE/exportação, alertas, simulador de preços e IA.

## Perfis
- `staff`: registra vendas, consulta produtos e histórico.
- `manager`: + produtos, compras, cadastros, despesas, contas e relatórios.
- `owner`: + equipe (`POST /api/auth/users`) e auditoria (`GET /api/audit`).

## Novidades
`/api/customers`, `/api/suppliers`, `/api/purchases` (custo médio ponderado), `/api/reports/dre`, `/alerts`, `/price`. Testes: `npm test`.
