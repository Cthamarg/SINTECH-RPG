# SINTECH RPG 1.0

O Terminal da Infranet reúne 124 registros do universo SINTECH. A versão preserva os endereços das 69 páginas de resultado originais e acrescenta 55 registros. A interface usa o modo texto do terminal original, com a marca em ASCII, fósforo vermelho e o prompt C:\SINTECH>.

## Publicar no GitHub Pages

1. Extraia este ZIP. Coloque seu conteúdo na raiz da branch de publicação do repositório, com `index.html` e `.nojekyll` lado a lado.
2. Faça commit e envie os arquivos ao GitHub.
3. Em **Settings → Pages → Build and deployment**, selecione **Deploy from a branch**. Escolha a branch que recebeu os arquivos e a pasta **/ (root)**, depois selecione **Save**.
4. Abra o endereço exibido em **Settings → Pages** quando a publicação terminar.

O site está pronto como HTML, CSS e JavaScript estáticos. Os links relativos permitem publicar tanto em um domínio próprio quanto no caminho `usuario.github.io/repositorio/`. Configure domínios personalizados em Settings → Pages.

[Documentação oficial de publicação por branch](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Explorar em uma sessão

- Digite um termo diretamente no **Terminal** para buscar. Use **HELP** para listar comandos, **DIR** para mostrar arquivos, **TYPE EDE-001A** para abrir o dossiê de New Eden e **CLS** para limpar a sessão. As setas para cima e para baixo percorrem o histórico.
- Use **ATLAS**, **CASOS**, **LOG** e **CRONOLOGIA** para abrir as áreas do arquivo. No catálogo, filtre por região ou categoria.
- Em **Investigações**, abra um dos quatro casos e marque as pistas visitadas. A palavra encontrada nos arquivos valida o registro de desfecho.
- Use o **Atlas** para localizar os setores da nave e a **Cronologia** para conferir as datas dos documentos.
- Guarde arquivos e registre anotações no **Caderno**. Os dados ficam no navegador em que foram criados.

As autenticações e os arquivos restritos fazem parte da ficção. O GitHub Pages serve os arquivos estáticos publicamente. O terminal de comandos pode ser reaberto depois do comando de encerramento. O alerta de rastreamento simula seus dados e os canais externos abrem por ação do visitante.

## Estrutura

- `index.html`, `arquivo.html`, `atlas.html`, `cronologia.html`, `investigacoes.html` e `caderno.html` são os pontos de entrada.
- `resultados/` e `resultados_site2/` abrigam o acervo original migrado. `arquivos/` contém as novas fichas, o índice de Yanse e a entrada do fac-símile de Brayfog.
- `assets/sintech.css` e `assets/sintech.js` são o visual e as interações compartilhadas. `assets/catalogo.js` contém títulos, códigos, apelidos, endereços, texto de busca e regras das investigações.
- Ao editar um dossiê, atualize seu HTML e o registro correspondente em `assets/catalogo.js`. O campo `hidden` retira a ficha da listagem geral e permite localizá-la por nome ou código exato. O campo **Origem** na ficha distingue o acervo e a expansão.

## Acervo da versão 1.0

O livro de Brayfog mantém as 107 páginas do PDF original. As 15 folhas de Yanse têm navegação própria. Fac-símiles ampliáveis e versões WebM das animações recuperadas fazem parte deste pacote. A Rede A.L.I.C.IA e a vitrine BioGênese mantêm os documentos e canais do acervo. Os formulários antigos dependiam de serviços externos ou de endpoints locais e deram lugar aos registros e links correspondentes.

