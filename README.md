# Clã do Machado — mapa de Phantyr

Site estático (Vite + TypeScript + Leaflet). Todo o conteúdo fica em `src/content/**.json` e é editável em `/admin`.

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # gera dist/
```

## Onde fica cada coisa
- `src/content/cidades` – cidades do mapa-múndi (posição `x`/`y`, ficha, texto, linha do tempo)
- `src/content/pontos` – assentamentos, covis, dungeons e pontos de interesse
- `src/content/panteao` – história e deuses (abrem em janela)
- `src/content/mapas-cidade` – mapas internos de cidade (`#/cidade/komora`), com NPCs
- `public/img` – imagens (use WebP)
- `public/img/mapa` – mapa do mundo em ladrilhos (não editar à mão). Para trocar o mapa, gere de novo a partir da imagem em alta resolução (proporção 2000:1697):
  `node scripts/gerar-tiles.mjs "caminho/do/mapa.webp"` (usa o `sharp`, já instalado com `npm install`).

Links: `#/local/<arquivo-da-cidade>` abre um local; `#/cidade/<mapa>` abre o mapa da cidade.
Para descobrir coordenadas: segure **Shift** e clique no mapa (copia `x, y`).

## Espelho entre dois repositórios
O site é publicado só pelo Netlify, a partir de um dos dois repositórios. O workflow `.github/workflows/espelho.yml` mantém os dois iguais, nos dois sentidos (a cada push na `main` e a cada 20 minutos). Para ligar, em cada repositório (*Settings → Secrets and variables → Actions*):
1. **Variável** `ESPELHO_REPO`: o outro repositório, no formato `dono/nome`.
2. **Segredo** `ESPELHO_TOKEN`: um token do GitHub com permissão de escrita **no outro repositório** (fine-grained: *Contents: read and write* **e** *Workflows: read and write*; clássico: `repo` e `workflow`).
3. O mesmo arquivo `espelho.yml` precisa existir nos dois repositórios. O repositório novo deve ser criado **vazio** (sem README).
Se os dois receberem mudanças ao mesmo tempo, o workflow junta sozinho; se houver conflito no mesmo trecho, ele falha com um aviso e é preciso fazer o merge à mão. Mudanças nos próprios arquivos de `.github/workflows` não passam pelo espelho automático (o token padrão não tem essa permissão): altere nos dois lados.

## Publicar (Netlify)
1. Suba esta pasta para um repositório no GitHub (a pasta do projeto deve ser a raiz do repositório).
2. No Netlify: *Add new site → Import from Git*. O `netlify.toml` já define build e publicação.

## CMS (/admin)
1. O CMS grava no repositório de `backend.repo` em `public/admin/config.yml` (hoje `TIteamcla/cla-do-machado`, o que o Netlify publica; o espelho leva a mudança ao outro). Acesse `/admin`, entre com GitHub (quem edita precisa de acesso de escrita ao repositório). Cada “Salvar” vira um commit e o Netlify republica.
2. Em desenvolvimento, `local_backend: true` edita os arquivos locais.

## Hexágonos (coordenadas do mapa)
O mapa do mundo tem uma grade de hexágonos de topo plano. `src/hex.ts` descreve essa grade (medida sobre a arte de 8192 px) e converte entre pontos do mapa e hexágonos.

- Numeração: colunas **C01–C114** (esquerda → direita) e linhas **L01–L83** (de cima para baixo). Colunas ímpares ficam meio hexágono mais abaixo. Exemplo: `C72-L41`.
- Aparece ao passar o mouse (canto inferior direito), no **Shift+clique**, na etiqueta "Hex ..." da página de cada local, e a grade pode ser ligada em *Mapas → Grade de hexágonos* (números no zoom máximo).
- `distancia(a, b)` dá a distância em hexágonos (base para o cálculo de tempo de viagem).
- A grade tem erro de poucos pixels no pior caso (≈7% de um hexágono). Para empurrar a grade inteira, ajuste `AJUSTE_Y` em `src/hex.ts` (positivo = desce).

## Viagem (tempo entre pontos)
Aba **Viagem** no menu. Em **Desenhar caminho**, ligue *Desenhar* e clique no mapa na origem, nas paradas e no destino (hexágonos ou locais): o site calcula o **melhor caminho** entre cada par de pontos seguidos, usando só o que estiver habilitado em **Grupo**, e soma o tempo. *Desfazer* tira o último ponto; *Limpar caminho* apaga tudo. A regra do clã:
- 1 hex = 1 dia a pé; todo o grupo montado = 2 hex por dia.
- Terreno difícil (floresta, montanha, deserto, neve) divide a velocidade por 2; água não se atravessa, exceto onde há estrada (ponte ou vau) ou quando é só 1 hexágono entre terra e terra.
- A montaria pode ignorar um terreno difícil (dropdown; ex.: camelo no deserto, bode na montanha); a estrada ignora o terreno difícil.
- Barco, teleporte e voo estão descritos abaixo. O **Transporte** (montaria voadora, 2 hex/dia, ou Spelljammer, 5 hex/dia) voa em linha reta e ignora terreno, água e estradas.
- **Arredondamento:** soma-se tudo e só o total é arredondado para cima; toda viagem leva no mínimo 1 dia.

Os dados ficam em `src/content/viagem/`:
- `terreno.json`: o terreno de cada hexágono (uma linha de texto por linha da grade). **Foi lido automaticamente da cor do mapa e pode ter erros.**
- `estradas.json`: ligações de estrada entre hexágonos vizinhos, detectadas pelo desenho pontilhado do mapa. **Incompleto e com alguns falsos traços.**
- `ajustes.json`: correções feitas pela equipe (terreno de um hexágono, estradas acrescentadas ou removidas). Editável em `/admin → Viagem`. Para conferir, ligue *Mapas → Terreno (conferência)* e *Estradas (conferência)* e use a grade de hexágonos e o rótulo do mouse para saber a coordenada.

## Domínios
Os domínios são definidos por hexágono em `src/content/viagem/dominios.json` (mesma grade do terreno: uma linha de texto por linha L01–L83, uma letra por coluna; `.` = sem domínio; as letras ligam à lista de domínios com nome e cor). Foi lido do desenho dos domínios por registro de imagem: o desenho foi encaixado sobre a imagem de referência (domínios sobre o mapa) e o centro de cada hexágono do mapa lê a cor do desenho naquele ponto (os hexágonos do desenho são ~3% maiores que os do mapa, então não há correspondência 1 para 1).
- Ligue *Filtros → Regiões* para ver o preenchimento, as fronteiras e os nomes.
- A etiqueta "Região: ..." da página de cada cidade e ponto agora é calculada pelo hexágono onde ele está (o campo antigo `dominio` dos cadastros não é mais usado).
- Para mudar um domínio, edite a letra do hexágono no arquivo (a coluna é a posição na linha).

## Alcance do Clã
Camada *Filtros → Alcance do Clã (temporada 4)*: todos os hexágonos a até **10 passos** do hexágono de Sheidrost (`src/alcance.ts`: `RAIO` e `CENTRO_SLUG`). É calculada pela grade de hexágonos, sem imagem.

## Jornais
Aba **Jornais** no menu: lista as edições (`src/content/jornais`, mais recentes primeiro). Cada edição é um arquivo JSON com `nome`, `edicao`, `data`, `manchete`, `imagem` (a capa, página 1) e, se o jornal tiver mais de uma página, `paginas` (lista com as imagens das páginas 2, 3, ..., na ordem de leitura). Clicar na miniatura abre o jornal em tela cheia, com zoom (roda do mouse, botões, duplo clique, pinça) e arrastar. Em edições com várias páginas, a miniatura mostra quantas são e o leitor troca de página pelos botões ‹ ›, pelas setas ←/→ (ou PageUp/PageDown) do teclado e deslizando para o lado (sem zoom). Também dá para cadastrar pelo `/admin → Jornais`: envie a capa em **Capa (página 1)** e as demais em **Páginas seguintes** (uma imagem por página; arraste para reordenar). Use imagens grandes (ex.: 1200 px de largura, WebP) para o texto ficar legível.

```json
{ "nome": "O Koboldiário", "edicao": 323, "imagem": "/img/koboldiario-323-1.webp",
  "paginas": ["/img/koboldiario-323-2.webp", "/img/koboldiario-323-3.webp"] }
```

## Botão do link de um local
Cidades e pontos podem ter um **link externo** (vira um botão na página do local). O campo **"Texto do botão do link"** (`link_texto`, no `/admin`) personaliza o texto (ex.: "Ouvir a música"); vazio = "Abrir link". Em cidades que têm mapa de cidade, o botão "Mapa" externo não aparece (só o "Mapa da cidade", em verde).

## Rotas aquáticas
Em `src/content/viagem/rotas-aquaticas.json`: 38 rotas, cada uma ligando **dois** portos/docas (`de` → `ate`) pelos hexágonos listados. Na aba **Viagem**: **"Usar passagens de barco"** só deixa embarcar numa ponta e descer na outra, pelo trajeto da rota, a `BARCO_HEX_POR_DIA` (4) hexágonos por dia (`src/viagem.ts`); rotas se encadeiam pelos portos em comum. **"Tenho barco próprio"** navega por qualquer hexágono de água (portos e docas incluídos). Ao clicar num porto ou doca no mapa, o painel lista as rotas que saem dele (destino, hexágonos e dias) e desenha as rotas no mapa. A passagem paga não entra na conta. *Filtros → Rotas aquáticas* mostra as rotas no mapa.

**Água a pé:** 1 hexágono de água entre dois hexágonos de terra pode ser atravessado sem barco, custando como terreno normal ("Travessia de 1 hex de água"). Dois ou mais hexágonos de água seguidos continuam exigindo estrada (ponte/vau), barco ou voo.

**Voo:** o seletor **Transporte** troca para *Montaria voadora* (2 hex/dia) ou *Spelljammer* (5 hex/dia): voa em linha reta até qualquer ponto, sem depender de terreno, água, estradas, barcos ou teleportes (`VOOS` em `src/viagem.ts`).

**Teleportes:** a caixa **"Usar teleportes"** liga os 15 pontos de teleporte entre si (todos com todos), a `TELEPORTE_DIAS` (0) dias por salto (`src/viagem.ts`, valor a confirmar). O cálculo escolhe sozinho se compensa teleportar; no desenho à mão, clique num ponto de teleporte e depois em outro para fazer o salto.


**Arredondamento:** todos os tempos são somados exatamente (barco = 0,25 dia por hexágono, voo etc.) e só o total da viagem é arredondado para cima; toda viagem leva no mínimo **1 dia**.


## Calendário

Aba **Calendário** (ícone de calendário no menu). Dados em `src/content/calendario/calendario.json`: meses, estações, nomes dos dias da semana, mensagens especiais (1º dia e meio de cada estação) e a **âncora** (`ancora`: data real = dia/mês/ano de Phantyr; hoje 28/10/2026 = 16 de Pentario, 1497). O ano tem 360 dias (12 meses de 30, 3 semanas de 10). **1 dia real = 3 dias de Phantyr** no horário de Brasília: até 8h dia 1, até 16h dia 2, até 0h dia 3. A conta (`src/calendario.ts`) foi conferida contra todas as linhas da planilha original.
