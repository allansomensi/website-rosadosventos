# Rosa dos Ventos — site da banda

Site oficial da banda Rosa dos Ventos: <https://bandarosadosventos.com.br>

Site 100% estático, gerado com [Astro](https://astro.build) e publicado no
[Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/).
Todo o conteúdo (agenda, textos, fotos, loja) fica neste repositório: não há
CMS, banco de dados nem segredos.

- [Como adicionar um show](#como-adicionar-um-show) ⭐
- [Editar o resto do conteúdo](#editar-o-resto-do-conteúdo)
- [Desenvolvimento local](#desenvolvimento-local)
- [Deploy](#deploy)
- [Domínio e DNS](#domínio-e-dns)
- [Segurança e cache](#segurança-e-cache)

---

## Como adicionar um show

A agenda fica em um único arquivo: **[`src/content/agenda.yaml`](src/content/agenda.yaml)**.
Dá para editar direto pelo site do GitHub, no computador ou no celular.

### Passo a passo

1. Abra o arquivo no GitHub:
   <https://github.com/allansomensi/website-rosadosventos/blob/main/src/content/agenda.yaml>
2. Clique no ícone de lápis (**Edit this file**), no canto superior direito
   do arquivo.
   - **No celular:** use o navegador (Chrome, Safari…) em github.com. O app
     GitHub Mobile serve para acompanhar, mas não edita arquivos. Se o lápis
     não aparecer, gire o celular ou use o menu `…` → **Edit file**.
3. Vá até o **final do arquivo** e cole o modelo abaixo, trocando os dados.
4. Clique em **Commit changes…**, escreva uma descrição curta (ex.:
   `agenda: show no Bar do Alce`), deixe marcado **Commit directly to the
   main branch** e confirme.
5. Pronto. Em 1 a 2 minutos a Cloudflare gera o site de novo e o show
   aparece em <https://bandarosadosventos.com.br/#agenda>.

### Modelo para copiar

```yaml
- data: 2027-03-20
  hora: "21:30"
  local: Bar do Alce
  cidade: Bento Gonçalves
  uf: RS
```

Com todos os campos opcionais:

```yaml
- data: 2027-04-10
  hora: "22:00"
  local: Festa da Uva
  cidade: Caxias do Sul
  uf: RS
  endereco: Rua Ludovico Cavinato, 1431 - Pavilhões
  mapa: https://maps.app.goo.gl/xxxxxxxx
  ingressos: https://www.sympla.com.br/xxxxxxxx
  status: confirmado
  observacao: Classificação 18 anos.
```

**Atenção ao formato:** cada show começa com `- data:` encostado na margem, e
as linhas seguintes têm **dois espaços** antes do nome do campo.

### Campos

| Campo        | Obrigatório | Como preencher                                                                                          |
| ------------ | ----------- | ------------------------------------------------------------------------------------------------------- |
| `data`       | sim         | `ANO-MÊS-DIA`, ex.: `2027-03-20`                                                                        |
| `hora`       | não         | Horário de Brasília **entre aspas**, ex.: `"21:30"`. Sem hora, aparece "A confirmar"                    |
| `local`      | sim         | Nome do local ou evento                                                                                 |
| `cidade`     | sim         | Nome da cidade                                                                                          |
| `uf`         | sim         | Sigla do estado em maiúsculas, ex.: `RS`                                                                |
| `endereco`   | não         | Rua, número, bairro                                                                                     |
| `mapa`       | não         | Link do Google Maps (começa com `https://`). Vira o botão "Como chegar"                                 |
| `ingressos`  | não         | Link de venda (começa com `https://`). Vira o botão "Ingressos"                                         |
| `status`     | não         | `confirmado` (padrão), `esgotado` (esconde o botão de compra) ou `cancelado` (show riscado, sem botões) |
| `observacao` | não         | Texto curto que aparece nos detalhes, ex.: `Entrada franca até as 22h`                                  |

### Mudou alguma coisa?

- **Show cancelado:** não apague, troque para `status: cancelado`. Ele
  continua aparecendo, riscado, até a data passar.
- **Ingressos esgotados:** `status: esgotado`.
- **Shows antigos:** não precisa apagar. Depois do dia do show ele some
  sozinho do site (inclusive para quem estiver com a página aberta). Se quiser
  manter o arquivo enxuto, pode apagar os antigos quando quiser.
- A ordem dos shows no arquivo não importa: o site ordena por data.

### E se eu errar alguma coisa?

**O site não sai do ar.** Antes de publicar, o build confere cada campo. Se
algo estiver errado, a publicação é cancelada e o site continua exatamente
como estava.

Para ver o que aconteceu:

- No GitHub, o commit fica com um **✗ vermelho** (aba _Actions_ ou ao lado do
  commit). Clique nele e abra o passo **pnpm run build**.
- Ou no painel da Cloudflare: **Workers & Pages → website-rosadosventos →
  Deployments**, abra o build com falha e veja o log.

O log diz qual show e qual campo estão errados, em português. Exemplo:

```text
[InvalidContentEntryDataError] agenda → 2027-02-30-bar-do-ze data does not match collection schema.

  hora: use o formato "HH:MM", ex.: "21:30"
  uf: use a sigla do estado em maiúsculas, ex.: RS
  ****: campo desconhecido: ingresos (confira a grafia)
```

Corrija o arquivo (mesmo passo a passo) e faça um novo commit.

---

## Editar o resto do conteúdo

Todo o conteúdo fica em [`src/content/`](src/content/) e as fotos em
[`src/assets/`](src/assets/). Os arquivos têm o mesmo formato da agenda e são
validados do mesmo jeito: campo errado = build cancelado, site no ar.

| Arquivo            | O que é                                                 |
| ------------------ | ------------------------------------------------------- |
| `agenda.yaml`      | Shows                                                   |
| `hero.yaml`        | Banner do topo da home (títulos, botão, fotos)          |
| `sobre.md`         | "Sobre a banda" (texto em Markdown)                     |
| `destaques.yaml`   | Os 3 cards de destaque da home                          |
| `musicos.yaml`     | Integrantes (`ordem` define a sequência na página)      |
| `produtos.yaml`    | Produtos da loja (`/loja`)                              |
| `contato.yaml`     | E-mail, WhatsApps e redes sociais (usados no site todo) |
| `contratante.yaml` | Área do contratante (`/contratante`): links e vídeos    |

**Fotos:** coloque o arquivo em `src/assets/<pasta>/` (JPG ou PNG, na maior
resolução que tiver) e aponte o caminho no YAML, ex.:
`foto: ../assets/musicos/fulano.jpg`. O build gera sozinho as versões AVIF e
WebP nos tamanhos certos. Para subir uma foto pelo GitHub: abra a pasta, **Add
file → Upload files**.

---

## Desenvolvimento local

Requisitos: **Node 26** (veja [`.node-version`](.node-version)) e **pnpm**
(a versão certa vem do campo `packageManager` do `package.json`, via Corepack).

```bash
corepack enable
```

```bash
pnpm install
```

```bash
pnpm dev
```

O site abre em <http://localhost:4321>.

### Scripts

| Comando             | O que faz                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`          | Servidor de desenvolvimento com recarga automática                                                            |
| `pnpm run build`    | Confere os tipos e o conteúdo (`astro check`) e gera o site em `dist/`                                        |
| `pnpm preview`      | Serve o `dist/` com o mesmo runtime da Cloudflare (`wrangler dev`, porta 8787), com `_headers` e `_redirects` |
| `pnpm run lint`     | ESLint + Prettier (só confere)                                                                                |
| `pnpm run lint:fix` | Corrige o que dá automaticamente                                                                              |
| `pnpm run test:e2e` | Testes de ponta a ponta (Playwright): agenda, console, CSP e interações                                       |
| `pnpm run deploy`   | Deploy manual (normalmente não é preciso: o deploy é automático)                                              |

Os testes geram builds próprios com uma agenda de exemplo
([`tests/fixtures/`](tests/fixtures/)) e uma data simulada, usando as
variáveis `AGENDA_FILE` e `AGENDA_NOW`. Elas existem **só para os testes**; o
site em produção não usa nenhuma variável de ambiente. Na primeira vez, rode
`pnpm exec playwright install chromium`.

Commits seguem o [Conventional Commits](https://www.conventionalcommits.org/pt-br/)
(conferido pelo commitlint) e o lint-staged formata os arquivos alterados
antes de cada commit.

### Estrutura

```text
├── astro.config.ts          # Astro: fontes, CSP, sitemap, prefetch, imagens
├── wrangler.jsonc           # Cloudflare Workers: assets, domínio
├── public/
│   ├── _headers             # Cabeçalhos de segurança e cache
│   ├── _redirects           # Redirecionamentos 301
│   ├── robots.txt
│   └── .well-known/security.txt
├── src/
│   ├── content/             # Conteúdo do site (YAML/Markdown)
│   ├── content.config.ts    # Validação de cada campo do conteúdo
│   ├── assets/              # Fotos originais (o build otimiza)
│   ├── pages/               # Rotas: /, /loja, /contratante, 404
│   ├── layouts/             # <head>, SEO, cabeçalho e rodapé
│   ├── components/          # Seções e componentes .astro
│   ├── scripts/             # JS do navegador (menu, agenda, loja, diálogos)
│   ├── lib/                 # Datas, agenda, dados estruturados
│   └── styles/global.css    # Tailwind CSS 4 e tema
├── tests/                   # Playwright
└── .github/workflows/ci.yml # Lint + build em PRs e na main
```

### Stack

- **Astro 7** (saída estática) com content collections validadas por Zod
- **TypeScript** no modo mais estrito (`astro/tsconfigs/strictest`)
- **Tailwind CSS 4** (`@tailwindcss/vite`)
- Imagens com `astro:assets` (AVIF + WebP, `srcset` responsivo)
- Fontes self-hosted pela Fonts API do Astro (Big Shoulders, Archivo, Space Mono)
- Zero framework de JS: a interatividade é feita com scripts pequenos em
  TypeScript, empacotados pelo Astro
- **Cloudflare Workers** (static assets) + Cloudflare Web Analytics
- pnpm, ESLint, Prettier, Playwright, husky, commitlint, lint-staged

---

## Deploy

O deploy é feito pelo **Workers Builds** (integração Git da Cloudflare): cada
push na `main` gera o site e publica. Pull requests e outras branches ganham
uma URL de prévia. O GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)) só
roda lint + build, não publica nada.

Configuração no painel da Cloudflare (**Workers & Pages →
website-rosadosventos → Settings → Build**):

| Campo                 | Valor                                |
| --------------------- | ------------------------------------ |
| Build command         | `pnpm run build`                     |
| Deploy command        | `pnpm exec wrangler deploy`          |
| Non-production deploy | `pnpm exec wrangler versions upload` |
| Root directory        | `/`                                  |

O nome do Worker no painel precisa ser igual ao `name` do
[`wrangler.jsonc`](wrangler.jsonc) (`website-rosadosventos`). Não há
variáveis de ambiente nem segredos para cadastrar.

---

## Domínio e DNS

O DNS de `bandarosadosventos.com.br` fica na Cloudflare (nameservers
apontados no Registro.br).

| Nome     | Tipo  | Valor                                    | Proxy       |
| -------- | ----- | ---------------------------------------- | ----------- |
| `@`      | —     | Custom Domain do Worker (automático)     | sim         |
| `www`    | AAAA  | `100::`                                  | sim         |
| `@`      | MX 10 | `mail.protonmail.ch`                     | não (cinza) |
| `@`      | MX 20 | `mailsec.protonmail.ch`                  | não (cinza) |
| `@`      | TXT   | `v=spf1 include:_spf.protonmail.ch ~all` | —           |
| `_dmarc` | TXT   | `v=DMARC1; p=quarantine`                 | —           |

- **Domínio raiz:** é um _Custom Domain_ do Worker, declarado em
  `wrangler.jsonc`. A Cloudflare cria o registro e o certificado sozinha.
- **`www`:** existe só para redirecionar. Uma **Redirect Rule** ("Redirect
  from WWW to root") manda tudo para o domínio raiz com 301, mantendo o
  caminho e a query string.
- **HTTPS:** **SSL/TLS → Edge Certificates → Always Use HTTPS** ligado.
- **Analytics:** Cloudflare Web Analytics com configuração automática (o
  script é injetado pela Cloudflare; as métricas vão para `/cdn-cgi/rum`).
- **Não ative o Bot Fight Mode:** ele injeta um script que a CSP do site
  bloqueia (e não traz benefício para um site estático).

### E-mail (Proton Mail)

Registros de e-mail ficam sempre **DNS only** (nuvem cinza), nunca com proxy.
Para concluir a configuração do Proton:

1. No Proton: **Settings → Domain names → Add domain** →
   `bandarosadosventos.com.br`.
2. Na Cloudflare (**DNS → Records**), crie o que o Proton pedir e ainda não
   existir:
   - `TXT` em `@` com `protonmail-verification=…`
   - 3 `CNAME` de DKIM: `protonmail._domainkey`, `protonmail2._domainkey` e
     `protonmail3._domainkey`, apontando para os endereços `….domains.proton.ch`
     que o Proton mostrar (**DNS only**).
3. No Proton, clique em **Verify** / **Check DNS** até tudo ficar verde.

MX, SPF e DMARC já estão criados.

---

## Segurança e cache

- **CSP estrita** gerada pelo Astro (`security.csp` em `astro.config.ts`):
  scripts e estilos só com hash ou do próprio site, sem `unsafe-inline`.
  Exceções: `https://static.cloudflareinsights.com` (Web Analytics) e o
  player do YouTube em `https://www.youtube-nocookie.com` (vídeos da área do
  contratante, carregado só ao clicar).
- **Cabeçalhos** em [`public/_headers`](public/_headers): HSTS (com
  `includeSubDomains` e `preload`), `X-Frame-Options`,
  `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
  `Cross-Origin-Opener-Policy` e `frame-ancestors 'none'`.
- **Cache:** tudo em `/_astro/*` tem nome com hash e é servido com
  `Cache-Control: immutable` por 1 ano. O HTML usa o padrão da Cloudflare
  (revalida a cada acesso), então um deploy aparece na hora.
- **Sem segredos:** o site não usa variáveis de ambiente, chaves nem tokens.
- **Dependências:** o pnpm só instala versões publicadas há pelo menos 24 h
  (`minimumReleaseAge`) e só roda scripts de instalação dos pacotes liberados
  em `allowBuilds` ([`pnpm-workspace.yaml`](pnpm-workspace.yaml)).

### security.txt — renovar todo ano

[`public/.well-known/security.txt`](public/.well-known/security.txt) tem um
campo `Expires` que **precisa ser renovado antes de vencer** (no máximo 1 ano
à frente). Próximo vencimento: **14/12/2027**. Basta editar a data e fazer
commit.
