# 📜 Spec & Dev Log — A-Maze Game

> Documento vivo de especificações, decisões de arquitetura e histórico de evolução do jogo seguindo o fluxo de **Spec-Driven Development**.

---

## 🎯 1. Visão do Produto & Intenção ("The Vibe")

- **Conceito:** Jogo de labirinto via web, com paredes finas de alta densidade visual, focado em raciocínio de rotas e exploração progressiva.
- **Dois Modos de Jogo no Menu:**
  1. 🏰 **Modo Aventura (Campanha em Mundos):** 4 Mundos temáticos (15 fases cada, totalizando 60 fases), progressão salva no navegador e sistema dinâmico de 3 estrelas por mundo.
  2. ♾️ **Modo Contínuo (Túnel Infinito):** Labirintos conectados lado a lado via rolagem suave de câmera, focado em tempo e maratona de labirintos.

---

## 🏗️ 2. Arquitetura Técnica & Decisões

| Componente | Escolha Técnica | Motivo / Racional |
| :--- | :--- | :--- |
| **Framework de Jogo** | [Phaser 3](https://phaser.io/) | Cenas para Menu/Fases/Vitória, câmeras contínuas para o modo túnel, efeitos visuais e tweening. |
| **Estrutura de Paredes** | Células com Arestas Finas (`top`, `right`, `bottom`, `left`) | Maximiza o espaço da tela, visual moderno e permite portas/paredes móveis ativadas dinamicamente. |
| **Algoritmo de Labirinto** | Randomized DFS / Kruskal / Prim | Geração procedural perfeita (sem ilhas inacessíveis e com becos estratégicos). |
| **Algoritmo de Solução / Rota** | BFS (Busca em Largura) | Calcula instantaneamente a distância mínima ($D$) da largada até a saída (ou passando por chaves). |
| **Persistência** | `localStorage` | Salva o desbloqueio de fases e a quantidade de estrelas obtidas em cada fase. |

---

## 🗺️ 3. Design dos Mundos do Modo Aventura (60 Fases)

### 🌍 Mundo 1: O Raciocínio Puro (Fases 1 a 15)
- **Mecânica:** Labirinto 100% visível, paredes finas.
- **Foco:** Encontrar mentalmente a rota ótima antes de sair andando.
- **Critério de Estrelas (Passos):**
  - ⭐️⭐️⭐️: $\le 1.10 \times D$ (labirintos pequenos) ou $\le 1.05 \times D$ (labirintos grandes)
  - ⭐️⭐️: $\le 1.40 \times D$
  - ⭐️: Completar a fase

### 🗝️ Mundo 2: As Chaves Perdidas (Fases 16 a 30)
- **Mecânica:** 1 a 3 chaves coloridas (Vermelha 🔴, Azul 🔵, Amarela 🟡) espalhadas em becos sem saída. Portões correspondentes trancando atalhos e a saída.
- **🎒 Mochila / Inventário:** As chaves vão para a barra de inventário no HUD. O jogador visualiza quais chaves já possui para abrir os respectivos portões.
- **Foco:** Rota de coleta eficiente.
- **Critério de Estrelas:** Baseado na distância ótima total (Largada ➔ Chave 1 ➔ Chave 2 ➔ Saída).

### 🕯️ Mundo 3: As Catacumbas Escuras (Fases 31 a 45)
- **Mecânica:** **Névoa de Guerra (Fog of War)** + **Tocha Consumida por Tempo Real** (evita ficar parado indefinidamente). Se a tocha apagar completamente, o personagem adormece/apaga e perde a fase.
- **🎒 Mochila / Itens Usáveis (Atalhos 1, 2, 3 ou clique no HUD):**
  - 🛢️ **Frasco de Óleo:** Guarda na mochila e usa quando quiser para restaurar +10s / +15s de chama na tocha.
  - 🕯️ **Lente de Foco:** Aumenta temporariamente o raio da visão no breu por 8 segundos.
  - ⚡ **Clarão de Relâmpago:** Dispara um flash que ilumina instantaneamente todo o labirinto visível por 2 a 3 segundos (memorização rápida de rota).
- **Calibragem do Tempo da Tocha:** 
  $$\text{Tempo Base} = (\text{Passos Mínimos} \times 0.20\text{s}) \times \text{Fator de Exploração}(2.5\text{ a }3.0)$$
  Itens adicionais de óleo posicionados estrategicamente em ramificações do labirinto.
- **Critério de Estrelas:**
  - ⭐️⭐️⭐️: Chegar à saída com $\ge 50\%$ de tocha restante.
  - ⭐️⭐️: Chegar à saída com $20\%$ a $49\%$ de tocha restante.
  - ⭐️: Chegar com a tocha quase no fim.

### ⚙️ Mundo 4: O Labirinto Vivo & Mecanismos Pesados (Fases 46 a 60)
- **Mecânica das Placas de Pressão:**
  - *Placas com Trava (Fases 46-52):* Pisar uma vez altera e trava paredes móveis pelo mapa.
  - *Placas Ponderadas / Contínuas (Fases 53-60):* Só continuam ativadas enquanto houver peso sobre elas.
- **🪨 Pedras Antigas / Pesos:** Espalhadas pelo labirinto. O jogador pode carregar na mochila e colocar em cima da placa para mantê-la pressionada (e retirar de volta se precisar mover para outro quebra-cabeça).
- **Consumo de Chaves (Mundo 2+):** Ao abrir um portão trancado, a respectiva chave é consumida/encaixada na fechadura permanentemente.
- **Critério de Estrelas:** Coletar a gema secreta da fase + alcançar a saída com resolução lógica.

---

## 🛣️ 4. Roadmap de Execução Passo a Passo

- [x] **Fase 1: Fundação** (Vite + Phaser + DFS + HUD com Cronômetro e Passos + Pop-up inicial + Vitest com 100% solvability).
- [ ] **Fase 2: Motor de Paredes Finas & Cálculo de Rota Ótima (BFS)**
  - Migrar gerador para células com arestas finas (`Cell` com paredes `N, S, E, W`).
  - Integrar cálculo em tempo real do $D$ ótimo no HUD com a lógica de 3 estrelas.
- [ ] **Fase 3: Menu Principal & Seletor de Fases**
  - Tela inicial com os 2 Modos: 🏰 Aventura e ♾️ Túnel Infinito.
  - Grid de seleção de fases com exibição das estrelas conquistadas (`localStorage`).
- [ ] **Fase 4: Mecânicas de Chaves e Portas (Mundo 2)**.
- [ ] **Fase 5: Névoa de Guerra & Sistema de Combustível de Tocha (Mundo 3)**.
- [ ] **Fase 6: Paredes Móveis e Botões (Mundo 4)**.
- [ ] **Fase 7: Modo Contínuo (Túnel Infinito com Câmera Pan)**.

---

## 📝 5. Log de Sessões & Decisões (Changelog)

### [2026-10-17] - Sessão 01: Fundação, HUD e Planejamento Macro
- Configuração do projeto isolado com `Makefile`, Vitest e Vite `--host` para rede local.
- Adicionado HUD com tempo, passos e pop-up inicial com trocadilho ("Pronto para se perder?").
- **Decisão Arquitetural:** Adoção de paredes finas universais para todos os modos.
- **Definição de Modos:** 2 modos principais (Aventura com 4 mundos x 15 fases e Modo Contínuo/Infinito).
- **Design de Estrelas:** Proporção dinâmica nos Mundos 1 e 2 ($1.05\times$ a $1.10\times$ para 3 estrelas) e combustível de tocha balanceado proceduralmente no Mundo 3.
