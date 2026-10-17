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

## 🗺️ 3. Design dos Mundos do Modo Aventura (120 Fases)

### 🌍 Mundo 1: O Raciocínio Puro (Fases 1 a 30)
- **Mecânica:** Labirinto 100% visível, paredes finas, bifurcações enganosas e rotas alternativas.
- **Estrutura dos 4 Níveis de Desafio do Mundo 1:**
  - *Fases 1 a 6 (Aquecimento):* Grades de `10x14` a `14x19`, ~25 a 55 passos mínimos.
  - *Fases 7 a 14 (Intermediário):* Grades de `15x20` a `20x27`, ~60 a 110 passos mínimos.
  - *Fases 15 a 22 (Avançado):* Grades de `21x28` a `27x35`, ~115 a 170 passos mínimos.
  - *Fases 23 a 30 (Mestre):* Grades de `28x36` a `33x43`, até 175 a 225 passos mínimos!
- **Critério de Estrelas (Passos):**
  - ⭐️⭐️⭐️: $\le 1.10 \times D$ (labirintos pequenos) ou $\le 1.05 \times D$ (labirintos grandes)
  - ⭐️⭐️: $\le 1.40 \times D$
  - ⭐️: Completar a fase

### 🗝️ Mundo 2: As Chaves Perdidas & Atalhos Celestiais (Fases 31 a 60)
- **Mecânica das Chaves:** 1 a 3 chaves coloridas (Vermelha 🔴, Azul 🔵, Amarela 🟡). Ao abrir uma porta, a chave é consumida/encaixada.
- **🪽 Asas de Pégaso:** Em fases selecionadas, permitem ao jogador dar um salto rasante por cima de uma parede para o corredor do outro lado, criando atalhos estratégicos vitais para 3 estrelas.
- **🎒 Mochila / Inventário:** Exibe as chaves e itens da fase. Ao concluir a fase, itens sobressalentes na mochila são convertidos em **🪙 Maze Coins**!
- **Critério de Estrelas:** Rota ótima de passos calculada (Largada ➔ Chaves ➔ Saída).

### 🕯️ Mundo 3: As Catacumbas Escuras (Fases 31 a 45)
- **Mecânica:** **Névoa de Guerra (Fog of War)** + **Tocha Consumida por Tempo Real**. Se a tocha apagar, o personagem adormece e a fase reinicia.
- **🎒 Relíquias Místicas de Iluminação:**
  - 🔥 **Brasa Primordial:** Restaura +10s / +15s de chama na tocha.
  - 👁️ **Olho de Hórus:** Expande uma aura divina que dobra o raio de visão na escuridão por 8s.
  - ⚡ **Orbe do Trovão:** Clarão relâmpago de 2 a 3 segundos revelando o labirinto inteiro para memorização.
- ⛅ **Nuvem Sagrada (Raro):** Levitação mágica sobre os muros por 3 segundos; ao expirar o tempo, a nuvem se dissipa e o personagem aterrissa no corredor!

### ⚙️ Mundo 4: O Labirinto Vivo & Mecanismos Pesados (Fases 46 a 60)
- **Mecânica das Placas de Pressão:**
  - *Placas com Trava:* Pisar uma vez altera e trava paredes móveis pelo mapa.
  - *Placas Ponderadas / Contínuas:* Exigem peso contínuo.
- **🪨 Blocos de Pedra Rúnica:** Espalhados pelo mapa. O jogador pode carregar na mochila, posicionar sobre a placa para manter a porta aberta e recolher se precisar mover para outro puzzle.
- **🪙 Economia & Loja:** Maze Coins acumuladas no Modo Aventura desbloqueiam skins de personagens, rastros visuais e temas gráficos no Menu Principal.

---

## 🛣️ 4. Roadmap de Execução Passo a Passo

- [x] **Fase 1: Fundação** (Vite + Phaser + DFS + HUD com Cronômetro e Passos + Pop-up inicial + Vitest com 100% solvability).
- [x] **Fase 2: Motor de Paredes Finas & Cálculo de Rota Ótima (BFS)**
  - Migração completa do gerador para células com arestas finas (`top`, `right`, `bottom`, `left`).
  - Cálculo automático em tempo real da rota ótima via BFS (`optimalSteps`).
  - HUD atualizado com `Passos: X / Ótimo` e cálculo dinâmico de ⭐️⭐️⭐️ em tempo real.
  - Testes unitários com Vitest atualizados e validados (100% de consistência de paredes e solucionabilidade).
- [x] **Fase 3: Menu Principal, Seletor de Fases & Persistência**
  - Cena de Menu Principal (`MenuScene.ts`) com visual místico, mostrador de Maze Coins e navegação.
  - Seletor de Mundos e Fases (`LevelSelectScene.ts`) com as 15 fases do Mundo 1 e aviso de "Em desenvolvimento" para os Mundos 2, 3 e 4.
  - Persistência com `SaveManager` (`localStorage`) salvando estrelas, moedas e níveis desbloqueados.
  - Dificuldade progressiva nas 15 fases do Mundo 1 (labirintos de 7x9 até 19x25).
  - Modal de vitória atualizado com recompensa de Maze Coins e botão "Próxima Fase ➔".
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
- **Design de Estrelas & Economia:** Proporção dinâmica para 3 estrelas, conversão de itens restantes em Maze Coins e loja de cosméticos.
- **Itens Místicos:** Brasa Primordial, Olho de Hórus, Orbe do Trovão, Asas de Pégaso, Nuvem Sagrada e Pedra Rúnica.
- **Entrega da Fase 2:** Implementado motor de paredes finas, cálculo BFS do menor caminho exibido no HUD e avaliação das estrelas ao vivo.
- **Entrega da Fase 3:** Implementado Menu Principal, Seletor de Fases com 15 fases progressivas no Mundo 1, salvamento automático via `SaveManager` (`localStorage`), recompensa de Maze Coins e bloqueios informativos para Mundos 2, 3 e 4.
