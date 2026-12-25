# Parada Obrigatória — Sistema da loja

Sistema simples de **entrada de produtos**, **saída (vendas)**, **relatórios** e **usuários**.
Funciona como app (PWA): dá para "instalar" no celular e no computador.

## O que tem
- **Dashboard**: vendas e lucro de hoje e do mês, gráfico dos últimos 30 dias, formas de pagamento, estoque baixo.
- **Entrada**: cadastra produto novo (nome, quantidade, valor pago, valor de venda) ou repõe o estoque.
- **Saída**: escolhe o produto, a quantidade, o valor (pode mudar só naquela venda) e o pagamento
  (dinheiro com troco, Pix, cartão débito ou crédito com parcelas).
- **Relatórios**: hoje, ontem, 7 dias, 30 dias, este mês, mês passado, escolher mês ou datas livres.
  Faturamento, lucro, custo, ticket médio, investimento em estoque, produtos mais vendidos.
  Exporta para planilha (Excel) e imprime.
- **Usuários** (só o administrador): criar, editar, trocar senha e excluir usuários.

## Primeiro acesso
- Usuário: `admin`
- Senha: `admin123`

O sistema obriga a trocar essa senha no primeiro login.

## Rodar no computador (teste)
Precisa do Node.js 22.13 ou mais novo (https://nodejs.org). Não precisa instalar mais nada.

```
npm start
```

Depois abra http://localhost:3000

## Colocar no ar com o Easypanel
1. Envie esta pasta para um repositório no GitHub.
2. No Easypanel: **Create Project** → **+ Service** → **App**.
3. Em **Source**, escolha **GitHub** e selecione o repositório (branch `main`).
4. Em **Build**, escolha **Dockerfile** (o arquivo já está pronto).
5. Em **Mounts**, adicione um **Volume**:
   - Name: `dados`
   - Mount Path: `/app/data`
   > Isso é MUITO importante: é onde fica o banco de dados. Sem isso, os dados somem a cada atualização.
6. Em **Domains**, a porta do app é **3000**. Ative o HTTPS (o Easypanel faz sozinho).
7. Clique em **Deploy**.

Para atualizar depois: envie as mudanças para o GitHub e clique em **Deploy** de novo.

## Instalar como app
- **Celular Android (Chrome)**: abra o site → menu ⋮ → "Instalar app" / "Adicionar à tela inicial".
- **iPhone (Safari)**: abra o site → botão Compartilhar → "Adicionar à Tela de Início".
- **Computador (Chrome/Edge)**: ícone de instalar na barra de endereço.

## Cópia de segurança (backup)
Todos os dados ficam no arquivo `loja.db` (pasta `/app/data` no servidor).
Faça uma cópia dele de vez em quando pelo Easypanel.

## Arquivos
- `server.js` — servidor e banco de dados (SQLite embutido no Node, sem instalar nada)
- `public/` — telas do sistema, logo e ícones
- `Dockerfile` — receita para o Easypanel montar o sistema
