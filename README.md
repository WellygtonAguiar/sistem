# Redirecionador automático (tipo Linktree com 1 link)

Pronto: este site abre **automaticamente** o link ativo quando alguém entra em `/`.
Você troca o destino a qualquer momento no painel `/admin`.

## Rodar localmente

```bash
ADMIN_TOKEN="seu-token-forte" node server.js
```

Acesse:
- Site: `http://localhost:3000/`
- Painel: `http://localhost:3000/admin`

## Como usar (grupo 1 -> grupo 2)
1. Abra `/admin`
2. Digite seu `ADMIN_TOKEN`
3. Salve o link do grupo 1
4. Quando lotar, troque para o link do grupo 2

Pronto: quem entrar no site principal será enviado automaticamente para o novo link.

## Publicar sem saber hospedar (Render - grátis)
Eu deixei o projeto preparado com `render.yaml`.

1. Suba este repositório no GitHub.
2. Crie conta em https://render.com
3. Clique em **New +** -> **Blueprint**
4. Selecione o repositório
5. Deploy automático (o Render lê `render.yaml`)
6. Ele vai gerar uma URL pública, tipo:
   `https://redirect-link.onrender.com`

Depois disso, use `/admin` nessa URL para trocar o link quando quiser.

## Rotas
- `GET /` -> redireciona 302 para o link salvo
- `GET /admin` -> painel
- `GET /api/link` -> lê link atual
- `POST /api/link` -> salva link (token + URL)
- `GET /health` -> healthcheck

## Observações de segurança
- Troque sempre `ADMIN_TOKEN` em produção.
- Não compartilhe o token.
