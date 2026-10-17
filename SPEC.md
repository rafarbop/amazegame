# 📜 Spec & Dev Log — A-Maze Game

> Documento vivo de especificações, decisões de arquitetura e histórico de evolução do jogo seguindo o fluxo de **Spec-Driven Development** (desenvolvimento guiado por especificação e intenção do criador).

---

## 🎯 1. Visão do Produto & Intenção ("The Vibe")

- **Conceito:** Um jogo de labirinto via web, visualmente limpo, moderno e acessível diretamente pelo navegador (desktop e mobile).
- **Sensação do Jogo:**
  - Descoberta e raciocínio espacial.
  - Labirintos procedurais únicos a cada partida (sempre uma experiência nova).
  - Controle fluido e responsivo do personagem.
  - Estrutura pronta para expansões graduais (fases, skins, névoa, cronômetro, multiplayer local).

---

## 🏗️ 2. Arquitetura Técnica & Decisões

| Componente | Escolha Técnica | Motivo / Racional |
| :--- | :--- | :--- |
| **Framework de Jogo** | [Phaser 3](https://phaser.io/) | Ecossistema completo 2D web: suporte nativo a cenas (menu, fases, vitória), câmeras, áudio, partículas e física. |
| **Linguagem** | [TypeScript](https://www.typescriptlang.org/) | Tipagem estática reduz bugs na lógica matricial do gerador de labirinto e colisões. |
| **Bundler & Dev Server** | [Vite](https://vitejs.dev/) | Hot Module Reload ultrarrápido em desenvolvimento e build estático minificado (`dist/`) compatível com GitHub Pages/Vercel. |
| **Automação** | `Makefile` | Facilidade de comandos (`make dev`, `make build`, `make install`) unificando o fluxo de trabalho. |
| **Algoritmo de Labirinto** | Randomized DFS (Recursive Backtracker) | Gera labirintos "perfeitos" (grafo conexo com caminhos sem saída bem distribuídos e garantia matemática de haver um caminho entre início e fim). |

---

## 🗺️ 3. Roadmap & Status das Fases

### Fase 1: Fundação & Mecânica Básica 🟢 *(Concluído)*
- [x] Configuração inicial do ambiente (Vite + TypeScript + Phaser 3 + Makefile + Git).
- [x] Algoritmo gerador de labirinto procedural (`maze.ts`).
- [x] Cena de jogo com renderização do labirinto (`GameScene.ts`).
- [x] Jogador inicial (círculo ciano no canto inferior esquerdo).
- [x] Saída com indicador visual pulsante no canto superior direito.
- [x] Movimentação contínua e suave via setas do teclado e teclas WASD.
- [x] Suíte de testes unitários com Vitest (`src/maze.test.ts`), verificando dimensões, limites e garantindo matematicamente que 100% dos labirintos gerados têm caminho para a saída.
- [x] Barra de HUD superior:
  - ⏱️ Cronômetro em tempo real (`MM:SS`).
  - 👣 Contador de passos dados.
  - 🔄 Botão "Novo Labirinto" interativo com hover effects.
- [x] Modal de Vitória com resumo estatístico completo (tempo total + passos) e botão "Jogar Novamente".

### Fase 2: Experiência & Menus (Próxima) 🟡 *(Em Planejamento)*
- [ ] Cena de Menu Inicial (`MenuScene.ts`) com título e botão "Iniciar Jogo".
- [ ] Transição fluida entre Menu -> Jogo.
- [ ] Botão no HUD para voltar ao Menu Inicial.

### Fase 3: Personalização & Mecânicas Adicionais ⚪ *(Backlog)*
- [ ] Seleção de personagens/skins (cores, ícones ou sprites animados).
- [ ] Sistema de dificuldades (tamanhos de grade: Fácil 15x15, Médio 21x25, Difícil 31x35).
- [ ] Recordes locais (LocalStorage com melhor tempo/menor quantidade de passos).
- [ ] Efeito de Névoa de Guerra (*Fog of War* / iluminação ao redor do jogador).
- [ ] Suporte a controles touch / botões virtuais na tela para celular.

---

## 📝 4. Log de Sessões & Decisões (Changelog do Processo)

### [2026-10-17] - Sessão 01: Pontapé Inicial & Prototipagem
- **Definição de escopo e nome:** Escolhido o nome `amazegame` para o repositório.
- **Estrutura de dependências:** Adotado o modelo isolado em `node_modules/` com auxílio do `Makefile` para facilitar comandos comuns.
- **Implementação do Labirinto:** Criada lógica em `src/maze.ts` utilizando pilhas iterativas para evitar estouro de pilha em grades grandes. Ponto de largada definido no canto inferior esquerdo e saída no topo direito.
- **Controles e Animação:** Implementada movimentação com tweens suaves para evitar pulos bruscos entre blocos e colisão estrita contra paredes.
- **Versionamento:** Git inicializado com `.gitignore` completo cobrindo Node, editores e sistemas operacionais.
- **Testes Automatizados:** Adicionado Vitest e `make test`. Teste de solucionabilidade via BFS garantindo que 50 labirintos gerados em lote sempre possuam caminho viável da entrada à saída.
- **Exposição na Rede Local:** Adicionada flag `--host` no Vite para permitir testes em celulares e outros dispositivos da rede local (`192.168.101.7:5173`).
- **HUD & Cronômetro:** Implementada barra superior com cronômetro contínuo, contador de passos a cada movimento válido, botão interativo para reiniciar a qualquer momento e modal de vitória com tela escurecida e estatísticas finais.
