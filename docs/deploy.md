# Migração Vercel → Cloudflare: passo a passo

Guia para colocar o site novo no ar no domínio `bandarosadosventos.com.br`,
sem derrubar o site atual durante a troca. Siga na ordem.

> Até o passo 4 nada muda para quem visita o site: o domínio continua
> apontando para a Vercel.

## 1. Criar o Worker pelo painel (Workers Builds)

Tudo pelo painel da Cloudflare, sem instalar nada no computador. O código
já está na `main`.

1. **Workers & Pages → Create → Workers → Import a repository**.
2. Conecte o GitHub (se pedir) e escolha `allansomensi/website-rosadosventos`.
3. Preencha:

| Campo                         | Valor                                |
| ----------------------------- | ------------------------------------ |
| Project name                  | `website-rosadosventos`              |
| Build command                 | `pnpm run build`                     |
| Deploy command                | `pnpm exec wrangler deploy`          |
| Non-production branch deploys | ligado                               |
| Non-production deploy command | `pnpm exec wrangler versions upload` |
| Root directory (path)         | `/`                                  |

4. **Create and deploy.** O primeiro build leva uns 2 minutos.

- O nome precisa ser igual ao `name` do `wrangler.jsonc`
  (`website-rosadosventos`), senão o build falha.
- Se for o primeiro Worker da conta, a Cloudflare pede para escolher um
  subdomínio `*.workers.dev`: escolha qualquer um.
- Não há variáveis de ambiente nem segredos para cadastrar. A versão do Node
  vem do arquivo `.node-version`. Se o build reclamar da versão, adicione a
  variável de build `NODE_VERSION` = `26` (**Settings → Build → Variables**)
  e refaça o deploy.
- O domínio ainda **não** está no `wrangler.jsonc` (a linha `routes` está
  comentada). Ele entra no passo 4, quando a zona já estiver na Cloudflare;
  antes disso o deploy falharia.
- A partir daqui, todo push na `main` publica o site sozinho.

## 2. Validar no `workers.dev`

Abra `https://website-rosadosventos.<seu-subdominio>.workers.dev` e confira:

- [ ] Home, `/loja`, `/contratante` e uma página inexistente (404)
- [ ] Agenda, menu no celular, detalhes de um show, vídeos, loja
- [ ] Nenhum erro no console do navegador (F12)

## 3. Adicionar o domínio na Cloudflare

1. **Add a domain** → `bandarosadosventos.com.br` → plano **Free**.
2. Na etapa de registros DNS, **não use o scan automático**. O DNS da Vercel
   tem um registro curinga (`*`) que responde a qualquer nome e o scan
   importaria centenas de registros lixo. Escolha importar um arquivo de
   zona, ou, se a Cloudflare já tiver importado, apague todos os registros.
3. Antes de importar, edite [`dns-zona.txt`](dns-zona.txt) e preencha os
   valores do Proton Mail (verificação e DKIM) que estão marcados com
   `COLE_AQUI` (Proton → **Settings → Domain names**).
4. **DNS → Records → Import and Export → Import** com o `dns-zona.txt`.
5. Confira que os registros de e-mail (MX, TXT, CNAMEs `_domainkey`) estão
   com a nuvem **cinza** (DNS only).

> Hoje o domínio não tem MX/SPF/DKIM publicados: o e-mail
> `contato@bandarosadosventos.com.br` provavelmente não está recebendo. Com
> a zona nova ele passa a funcionar; no Proton, clique em **Check DNS** para
> confirmar.

## 4. Trocar os nameservers no Registro.br

1. Anote os dois nameservers que a Cloudflare mostrou (ex.:
   `xxx.ns.cloudflare.com`).
2. Em <https://registro.br> → **Painel → bandarosadosventos.com.br → DNS →
   Alterar servidores DNS**, troque os da Vercel pelos da Cloudflare.
   Se o DNSSEC estiver ativo no Registro.br, desative antes.
3. Espere a Cloudflare marcar a zona como **Active** (minutos a algumas horas;
   chega e-mail).
4. No `wrangler.jsonc`, tire o `//` da linha `"routes"` e faça commit na
   `main` (dá para editar pelo GitHub, ou me pedir). O deploy automático
   liga o Custom Domain `bandarosadosventos.com.br`, que aparece em
   **Workers & Pages → website-rosadosventos → Settings → Domains & Routes**.
5. Abra <https://bandarosadosventos.com.br> e confira que é o site novo.
6. **Só então** remova o domínio na Vercel (**Project → Settings → Domains →
   Remove**, para o raiz e o `www`).

## 5. `www` → domínio raiz e HTTPS

1. O registro `AAAA www 100::` com proxy (nuvem laranja) já veio no arquivo de
   zona. Se não veio, crie.
2. **Rules → Redirect Rules → Create rule → Templates → "Redirect from WWW
   to root"**: status **301**, **Preserve query string** marcado. Salve.
3. **SSL/TLS → Edge Certificates → Always Use HTTPS**: ligado.

## 6. Analytics e o que não ativar

- **Web Analytics:** **Analytics & Logs → Web Analytics → Add a site** →
  `bandarosadosventos.com.br` → configuração automática. O script fica
  liberado na CSP (`static.cloudflareinsights.com`) e as métricas vão para
  `/cdn-cgi/rum` no próprio domínio.
- **Não ative o Bot Fight Mode** (**Security → Bots**). Ele injeta um script
  que a CSP do site bloqueia, gerando erros no console, e não protege nada
  num site estático.
- Opcional: **DNS → Settings → DNSSEC** → ativar e cadastrar o registro DS no
  Registro.br.

## 7. Verificação final e limpeza

Com o site no domínio, conferir (o Claude pode fazer isso):

- [ ] Status HTTP de todas as rotas (200 nas páginas, 404 no resto)
- [ ] `http://` → `https://`, `www` → raiz, `/sitemap.xml` →
      `/sitemap-index.xml`
- [ ] Cabeçalhos de segurança (HSTS, CSP, X-Frame-Options…)
- [ ] `/robots.txt`, `/sitemap-index.xml`, `/.well-known/security.txt`
- [ ] MX, SPF, DKIM e DMARC respondendo; e-mail de teste entrando e saindo

Depois de tudo aprovado:

1. Remover o código antigo (`legacy-next/`) do repositório.
2. **Arquivar o projeto no Sanity** (sanity.io/manage).
3. **Excluir o projeto na Vercel.**
