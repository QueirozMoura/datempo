# DáTempo

App que diz a hora certa de sair de casa com base na posição em tempo real dos ônibus de São Paulo, usando a [API Olho Vivo](https://www.sptrans.com.br/desenvolvedores/) da SPTrans.

Já existem a API (`apps/api`) e o front-end (`apps/web`), onde você busca uma linha, escolhe o sentido e acompanha os ônibus no mapa. Planejado: PWA, notificações push, histórico de atrasos e Prisma + PostgreSQL.

## Requisitos

- Node.js 20.19 ou mais novo (na linha 22, 22.12 ou mais novo)
- Um token da API Olho Vivo

## Como pegar o token da SPTrans

1. Acesse <https://www.sptrans.com.br/desenvolvedores/> e faça o cadastro (ou login).
2. Na área **Meus Aplicativos**, crie um aplicativo.
3. Copie o token gerado.

O token é secreto: não o coloque no código nem no git.

## Configuração

Na raiz do projeto:

```bash
npm install
cp -n apps/api/.env.example apps/api/.env
```

Abra `apps/api/.env` e preencha:

```
OLHOVIVO_TOKEN=seu_token_aqui
PORT=3333
```

O `.env` está no `.gitignore`. A API não sobe sem o `OLHOVIVO_TOKEN`.

## Como rodar

| Comando | O que faz |
|---|---|
| `npm run dev` | sobe a API e o front juntos, reiniciando ao salvar |
| `npm run dev -w apps/api` | sobe só a API |
| `npm run dev -w apps/web` | sobe só o front |
| `npm test` | testes da API e do front (não precisam de token) |
| `npm run typecheck` | verifica os tipos |
| `npm run build` | compila a API e o front |
| `npm start` | roda a API compilada (não serve o front) |

Depois de mudar o `.env`, reinicie o `npm run dev`.

## Front-end

Com o `.env` configurado, rode `npm run dev` na raiz e abra <http://localhost:5173>.

1. Busque uma linha pelo número ou nome (ex.: `8000`) e aperte Enter.
2. Escolha o card do sentido desejado.
3. Os ônibus aparecem no mapa e as posições são buscadas a cada 15 segundos (pausa com a aba escondida). Toque em um ônibus para ver prefixo, acessibilidade e horário da última posição, em horário de São Paulo.

O front chama `/api/*`, e o proxy do Vite repassa para `http://localhost:3333` (veja `apps/web/vite.config.ts`). Se mudar o `PORT` da API, mude o proxy também. O proxy só existe no servidor de desenvolvimento (e no `vite preview`); a publicação em produção ainda não está definida.

O mapa usa tiles do OpenStreetMap, sujeitos à [política de uso](https://operations.osmfoundation.org/policies/tiles/): a atribuição no canto do mapa precisa continuar visível.

## Rotas

```bash
# Saúde da API
curl http://localhost:3333/health

# Busca linhas por número ou nome
curl "http://localhost:3333/linhas?busca=6000"

# Posição dos ônibus de uma linha (codigoLinha vem da busca acima)
curl http://localhost:3333/linhas/CODIGO_LINHA/posicoes

# Busca paradas por nome ou endereço
curl "http://localhost:3333/paradas?busca=afonso"

# Previsão de chegada em uma parada (codigoParada vem da busca acima)
curl http://localhost:3333/paradas/CODIGO_PARADA/previsao
```

`codigoLinha` é o código interno da SPTrans (um para cada sentido), não o número do letreiro.

Segundo a documentação da SPTrans, a busca de paradas cobre apenas paradas de corredores. Se o seu ponto não aparecer, o código pode ser procurado nos dados GTFS da SPTrans.

Erros seguem o formato `{ "erro": "mensagem" }`: 400 (parâmetro inválido), 404 (não encontrado), 502 (falha na Olho Vivo) e 500 (erro interno).

Os horários `atualizadoEm` são UTC. `horarioReferencia` e `horarioPrevisto` vêm da SPTrans como `HH:mm`, sem fuso.

## Estrutura

```
apps/api/src
├── config/    variáveis de ambiente
├── routes/    rotas do Fastify
├── services/  client da Olho Vivo
├── types/     respostas da API e objetos do domínio
├── app.ts     monta o Fastify
└── server.ts  sobe o servidor

apps/web/src
├── components/  busca, cards, mapa, marcadores e status
├── hooks/       busca de linhas e posições
├── services/    chamadas à API, horário, trajeto e polling
├── types/       tipos reaproveitados da API
└── App.tsx      monta a tela
```
