# Rota Tecnica Goiania

Aplicativo web para visualizar no mapa os tecnicos e suas rotas em Goiania usando a planilha compartilhada como fonte de dados.

## Como funciona

- O app le automaticamente a planilha publica do Google Sheets.
- A aba do dia e selecionada automaticamente, por exemplo `30/05 SAB`.
- Cada tecnico aparece no mapa pelo atendimento atual, atrasado ou proximo.
- O ponto no mapa e calculado primeiro pelo campo `LOGIN`/`LOCALIZACAO`, porque ele contem setor, bairro ou predio tudo junto sem espacos.
- Quando o bairro/setor nao e reconhecido no login, o app usa `REGIAO` como segunda opcao e Goiania como fallback.
- A tela atualiza a cada 60 segundos e tambem tem o botao `Atualizar`.

## Como abrir localmente

```powershell
npm start
```

Depois acesse:

```text
http://localhost:3000
```

## Como publicar na web

O projeto ja esta pronto para hospedagem Node.js. Opcoes simples:

### Render

1. Crie uma conta em https://render.com.
2. Envie esta pasta para um repositorio no GitHub.
3. No Render, crie um `Web Service`.
4. Escolha o repositorio.
5. Use:

```text
Start Command: npm start
Health Check Path: /health
```

O Render define a porta automaticamente pela variavel `PORT`.

### Railway

1. Crie uma conta em https://railway.app.
2. Crie um projeto a partir do repositorio GitHub.
3. O Railway detecta o Node e executa `npm start`.

### VPS ou servidor proprio

No servidor:

```bash
node server.js
```

Para deixar rodando sempre, use PM2:

```bash
npm install -g pm2
pm2 start server.js --name rota-tecnica
pm2 save
```

Depois aponte um dominio para o servidor e libere a porta usada, normalmente com proxy Nginx para HTTPS.

### Docker

```bash
docker build -t rota-tecnica-goiania .
docker run -p 3000:3000 rota-tecnica-goiania
```

## Variaveis de ambiente

```text
PORT=3000
HOST=0.0.0.0
SHEET_ID=1YGiWk-_N_Ue1AYlLy_kGv4J3GaGuOc7anrEup5gVyY8
SHEET_REFRESH_MS=60000
```

## Planilha usada

```text
https://docs.google.com/spreadsheets/d/1YGiWk-_N_Ue1AYlLy_kGv4J3GaGuOc7anrEup5gVyY8/edit?usp=sharing
```

O app espera estas colunas principais nas abas diarias:

- `NOME`
- `LOCALIZACAO` ou `LOGIN`
- `DATA DE ABERTURA`
- `PERIODO`
- `CAUSA`
- `TECNICO`
- `REPASSADO`
- `FEITO`
- `REGIAO`
- `OBS`
- `MOTIVO REAGENDAMENTO`

## Status no mapa

- `Agora`: tecnico com OS pendente no horario atual.
- `Atrasado`: existe OS pendente com periodo ja vencido.
- `Proximo`: proxima OS ainda vai iniciar.
- `Finalizado`: todas as OS do tecnico estao marcadas como feitas.

## Para melhorar a precisao

O campo `LOGIN` pode vir como `jardimamerica48622`, `pedroludovico9019c1`, `2jdcanedo2346c3` ou formatos parecidos. O app procura o bairro/setor dentro desse texto.

Se quiser precisao exata por rua, inclua colunas `LATITUDE` e `LONGITUDE` na planilha. Sem isso, o mapa mostra a localizacao aproximada pelo bairro/setor encontrado no login.
