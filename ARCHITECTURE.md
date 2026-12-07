# Arquitetura do Projeto Stremio Catalogy

## Visão Geral

O projeto utiliza uma arquitetura baseada em configuração dinâmica para evitar catálogos hardcoded no código.

Fluxo geral:

```text
Excel
 ↓
JSON
 ↓
CONFIG
 ↓
Manifest
 ↓
MDBList
 ↓
Stremio
```

---

# Estrutura do Projeto

```text
project/

config/
├── anime.json
├── movie.json
├── series.json
└── infantil.json

main.js
package.json
```

---

# Fonte da Verdade

A fonte oficial das configurações é a planilha:

```text
Planner Addons Stremio.xlsx
```

A planilha gera os JSONs da pasta:

```text
config/
```

Os arquivos JSON são utilizados pelo addon em tempo de execução.

---

# Estrutura dos JSONs

Exemplo:

```json
{
  "group": "populares",
  "name": "trending",
  "user": "hboinay",
  "slug": "trending-movies",
  "default": true
}
```

## Campos

### group

Grupo exibido na navegação.

Exemplo:

```text
populares
generos
streaming
franquias
```

### name

Nome da lista.

Exemplo:

```text
trending
top-imdb
rotten-tomatoes
```

### user

Usuário MDBList.

Exemplo:

```text
hboinay
snoak
garycrawfordgc
```

### slug

Slug da lista MDBList.

Exemplo:

```text
trending-movies
imdb-top-250-movies
```

### default

Indica a lista padrão de um grupo.

Exemplo:

```json
"default": true
```

---

# Categorias Atuais

```text
movie
series
animes
infantil
```

---

# Fluxo de Navegação

## Categoria

Exemplo:

```text
movie
```

Retorna:

```text
todos
populares
generos
streaming
franquias
```

Endpoint:

```text
/groups/movie.json
```

---

## Grupo

Exemplo:

```text
movie
↓
populares
```

Retorna:

```text
trending
top-imdb
rotten-tomatoes
mais-assistidos
```

Endpoint:

```text
/options/movie/populares.json
```

---

## Lista Padrão

Exemplo:

```text
movie
↓
populares
```

Retorna:

```text
trending
```

Endpoint:

```text
/default/movie/populares.json
```

---

## Catálogo

Lista padrão:

```text
/catalog/movie/movie-populares.json
```

Lista específica:

```text
/catalog/movie/movie-populares.json?list=top-imdb
```

---

# Funções Principais

## loadConfig()

Carrega os JSONs da pasta:

```text
config/
```

---

## buildManifestCatalogs()

Gera os grupos exibidos pelo Stremio.

---

## getGroups()

Retorna todos os grupos de uma categoria.

Exemplo:

```js
getGroups("movie")
```

---

## getCatalogOptions()

Retorna todas as listas de um grupo.

Exemplo:

```js
getCatalogOptions(
  "movie",
  "populares"
)
```

---

## getDefaultCatalog()

Retorna a lista padrão de um grupo.

---

## findCatalogByName()

Localiza uma lista específica.

Exemplo:

```js
findCatalogByName(
  "movie",
  "populares",
  "top-imdb"
)
```

---

## findCatalogById()

Resolve o catálogo padrão a partir do ID recebido pelo Stremio.

---

# Convenções

Todos os valores devem ser:

```text
minúsculos
sem acentos
sem espaços
```

Exemplos:

```text
populares
generos
top-imdb
lancamentos
```

Evitar:

```text
Populares
Gêneros
Top IMDb
Lançamentos
```

---

# Próximas Evoluções

- Streaming
- Doramas
- Documentários
- Esportes
- Interface visual para seleção de grupos
- Geração automática dos JSONs a partir da planilha
```
