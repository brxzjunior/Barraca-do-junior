# Barraca do Junior — Cardápio Digital

Site e cardápio digital **mobile-first** da **Barraca do Junior**, projetado com experiência de aplicativo para venda de pastéis e salgados na praia, atendendo tanto clientes brasileiros quanto turistas estrangeiros.

---

## Visão Geral do Site

O projeto foi concebido para uso direto no celular à beira do rio, priorizando leitura confortável sob luz natural, carregamento leve em redes móveis e navegação simples com uma só mão.

### Principais Características

- **Identidade Visual de Praia de Rio (Regra 60-30-10)**
  - **60% Base Neutra:** fundos claros (`#FFFFFF` e `#FAF8F4` areia clara) para leitura limpa e alto contraste.
  - **30% Estrutura Secundária:** azul-petróleo fluvial (`#0F4C5C`) inspirado nas águas do rio para identidade institucional e elementos estruturais.
  - **10% Ação e Destaque:** laranja dourado (`#C2410C` / `#9A3412`) para botões principais, destaques e preços.
  - **Tipografia:** `Outfit` nos títulos e `Plus Jakarta Sans` no corpo de texto (mínimo de `16px` no mobile).

- **Experiência Multilíngue (`pt-BR`, `en`, `es`)**
  - **Português brasileiro (`pt-BR`)** como idioma padrão na primeira visita.
  - **Inglês (`en`)** e **Espanhol (`es`)** disponíveis imediatamente no cabeçalho sem recarregar a página.
  - Detecção discreta do idioma do navegador para sugerir a troca ao turista sem sobrescrever sua escolha manual.
  - Preferência salva em `localStorage` e preservada entre páginas, com atualização dinâmica do atributo `lang` do HTML.
  - Arquitetura pronta para traduzir cada produto individualmente (nome, descrição, ingredientes e informações comerciais) e adicionar novos idiomas sem reestruturar a interface.

- **Experiência Mobile-First e PWA**
  - Layout pensado prioritariamente para telas de `360px` a `430px`, adaptável a tablets e desktops.
  - Botões e links interativos com área mínima de toque de `44×44px` e zero rolagem horizontal.
  - Configurado como Progressive Web App (`manifest.json`, ícones para tela inicial e `service-worker.js` para abertura offline da interface já visitada).

- **Acessibilidade, Movimento e Performance**
  - Navegação por teclado, link de salto para o conteúdo principal, foco visível (`:focus-visible`) e atributos ARIA semânticos.
  - Header fixo com glasmorfismo sutil ao rolar e barra discreta de progresso de leitura.
  - Animações progressivas via `IntersectionObserver`, respeitando `prefers-reduced-motion: reduce`.
  - Imagens otimizadas em WebP com fallback JPEG e dimensões explícitas para evitar deslocamento de layout.

---

## Desenvolvimento Incremental (Etapa 1)

O site está estruturado em etapas para manter a base organizada e estável:

- **Etapa atual (Etapa 1):** estrutura visual, identidade, navegação entre páginas, sistema completo de idiomas, preparo para PWA, testes automatizados e configuração de publicação.
- **Sem dados fictícios:** nenhum produto, preço, telefone, endereço ou horário comercial é exibido até que os dados reais da barraca sejam fornecidos e adicionados nas próximas etapas.

---

## Organização dos Arquivos

| Caminho | Finalidade |
| --- | --- |
| `index.html` | Página inicial com hero, área preparada para o cardápio, apresentação do atendimento e rodapé. |
| `catalogo.html` | Página dedicada ao catálogo digital, compartilhando cabeçalho, idiomas e componentes visuais. |
| `assets/css/tokens.css` | Variáveis CSS (`:root`) de cores 60-30-10, fontes, raios, sombras e camadas. |
| `assets/css/input.css` | Entrada de configuração `@theme` do Tailwind CSS. |
| `assets/css/tailwind.css` | Folha de estilos Tailwind compilada para uso estático e offline. |
| `assets/css/main.css` | Estilos complementares de layout, glasmorfismo, botões e animações. |
| `assets/js/config.js` | Configuração central da marca e espaços reservados para contato e localização reais. |
| `assets/js/i18n/` | Dicionários separados por idioma (`pt-BR.js`, `en.js`, `es.js`) e motor de tradução (`index.js`). |
| `assets/js/catalog.js` | Renderizador modular de cards de produtos e tratamento do estado inicial do catálogo. |
| `assets/js/animations.js` | Comportamento do header ao rolar, barra de progresso e animações de entrada. |
| `assets/js/pwa.js` | Registro do Service Worker e suporte à adição à tela inicial em Android e iOS. |
| `assets/js/main.js` | Inicialização coordenada dos módulos da página. |
| `assets/images/` | Imagens gastronômicas otimizadas (`hero-pastel.webp`, `hero-pastel-800.webp`, `hero-pastel.jpg`). |
| `assets/icons/` | Ícone do navegador (`favicon.svg`) e ícones do aplicativo PWA. |
| `manifest.json` | Metadados de aplicativo web para tela inicial e tema do navegador. |
| `service-worker.js` | Estratégia de cache de recursos estáticos para disponibilidade offline da interface. |
| `vercel.json` | URLs limpas, cabeçalhos de segurança e regras de cache para publicação estática. |
| `tests/evals.mjs` | Verificações estruturais, de traduções, acessibilidade, PWA e ausência de dados fictícios. |
| `tests/harness.mjs` | Testes ponta a ponta com Playwright em desktop (`1440×900`) e mobile (`390×844`). |
| `.github/workflows/ci.yml` | Fluxo de integração contínua para validar alterações na branch `main`. |

### Onde editar apenas o visual

Para ajustar cores, fontes, espaçamentos e layout sem alterar funções JavaScript, basta editar:

- `assets/css/tokens.css`, `assets/css/main.css` e `assets/css/input.css`
- `index.html` e `catalogo.html` (preservando os atributos `data-i18n`, `data-i18n-attr`, `data-lang-option` e os IDs de montagem)
- Imagens e ícones em `assets/images/` e `assets/icons/`
