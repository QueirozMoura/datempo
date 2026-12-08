# DáTempo

App que diz a hora certa de sair de casa com base na posição em tempo real dos ônibus de São Paulo, usando a [API Olho Vivo](https://www.sptrans.com.br/desenvolvedores/) da SPTrans.

Por enquanto existe só a base do back-end. Planejado: PWA em React com mapa, notificações push e histórico de atrasos (em `apps/web`, ainda não criado), além de Prisma + PostgreSQL.

## Requisitos

- Node.js 20.12 ou mais novo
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
| `npm run dev` | desenvolvimento, reinicia ao salvar |
| `npm test` | testes com a Olho Vivo simulada (não precisa de token) |
| `npm run typecheck` | verifica os tipos |
| `npm run build && npm start` | compila e roda a versão compilada |

Depois de mudar o `.env`, reinicie o `npm run dev`.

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
```
