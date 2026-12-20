# Mundo 2 — Plano de implementação

Este documento preserva o plano aprovado para o Mundo 2 e as decisões que devem orientar suas próximas fases. A especificação funcional complementar está em [SPEC.md](./SPEC.md).

## Objetivo e abordagem

Implementar o Mundo 2 em etapas, preservando o comportamento do Mundo 1. A primeira entrega contempla seis fases jogáveis com chaves e portas consumíveis; a campanha permanece planejada para 30 fases.

## Decisões confirmadas

- Manter 30 fases planejadas; entregar as primeiras seis jogáveis.
- Desbloquear o Mundo 2 após concluir as 30 fases do Mundo 1.
- Reutilizar os mesmos patamares de tamanho de grade do Mundo 1: fases 1–6 (10×14 a 14×19), 7–14 (15×20 a 20×27), 15–22 (21×28 a 27×35) e 23–30 (28×36 a 33×43).
- Nas seis primeiras fases, usar uma chave vermelha e uma porta vermelha; não incluir coletáveis de Asa de Pégaso. Adiar a Pena de Pégaso (`extra_wing`) como relíquia geral da Loja, fora deste escopo.
- A chave pertence apenas à tentativa atual, abre automaticamente a porta correspondente ao atravessá-la e é consumida. A porta fica aberta após o consumo. Não há transferência de chaves entre fases nem persistência no save.
- Usar no Mundo 2 os mesmos limites de estrelas do Mundo 1: três estrelas até 1,10×D; duas até 1,40×D; uma ao concluir. D inclui os desvios obrigatórios para coletar as chaves.
- Preservar a recompensa por repetir fases já concluídas.
- Cada cor terá no máximo uma chave e uma porta por fase. A progressão planejada é: uma cor nas fases 1–6; vermelho e azul nas fases 7–14, primeiro sequenciais e depois paralelos; duas ou três cores nas fases 15–22; até três cores nas fases 23–30.
- Se a geração validada de três gargalos reais não couber no limite de tentativas ou no orçamento de performance, usar no máximo duas portas por fase e aumentar a dificuldade posterior por grade, braiding e distância das chaves.
- Disponibilizar um bypass apenas em desenvolvimento por `VITE_UNLOCK_ALL_WORLDS=true`; a condição também deve exigir `import.meta.env.DEV`, não deve escrever no save e não deve liberar o Mundo 2 em produção. O alvo local é `make dev-world2`.

## Etapas e estado atual

1. **Atualizar a SPEC e o guia visual** para registrar consumo de chaves, ausência de asas nativas, relíquia adiada, progressão de cores/tamanho, regra de gargalos e fallback de duas portas. **Concluído.**
2. **Implementar a geração inicial isolada** em `src/world2Maze.ts`, sem alterar o gerador do Mundo 1. As seis fases atuais usam uma chave vermelha e uma porta vermelha em aresta-ponte real. **Concluído para a fatia inicial; múltiplas portas seguem para expansão futura.**
3. **Implementar BFS de rota ótima** com estado separado para `keysMask` e `openDoorsMask`, contando os desvios para coletar chaves. **Concluído para as fases iniciais.**
4. **Adicionar progresso por mundo**, migrando o campo legado do Mundo 1 e oferecendo o bypass local sem persistir vitórias de teste. **Concluído.**
5. **Habilitar seleção e gameplay das seis fases iniciais**, incluindo chave, porta, bloqueio sem chave, HUD e cálculo de estrelas. **Concluído.**
6. **Validar geração, progressão, bypass e regressão do Mundo 1** com testes e build. **Concluído para a fatia inicial.** A expansão deve adicionar testes de puzzles com múltiplas portas e fallback.

## Dependências para expansão futura

- A progressão com duas ou três portas depende da validação de zonas e da ordem de acesso às chaves.
- O gameplay de novos tipos de puzzle depende da extensão do solver, do HUD e dos dados de fase.
- A expansão não deve modificar a lógica existente de geração do Mundo 1; preferir manter as regras novas isoladas no módulo do Mundo 2.

## Considerações técnicas

- O solver deve distinguir a chave carregada da porta já aberta. Consumir a chave sem registrar a porta aberta faria a rota de retorno parecer bloqueada.
- Cada porta deve ser uma aresta-ponte real: removê-la precisa desconectar o acesso à zona protegida/saída. Uma porta numa rota mínima que pode ser contornada é apenas decorativa e deve ser rejeitada.
- Em sequências, as chaves devem estar em zonas alcançáveis após abrir apenas as portas anteriores; em paralelo, todas devem ser alcançáveis antes da respectiva porta ser necessária.
- Como há no máximo uma porta por cor, o bitmask de chaves restantes é suficiente para a primeira versão; portas abertas precisam de bitmask separado. Se o limite 1:1 mudar, rever o estado do solver.
- A Asa nativa fica removida do Mundo 2. A Pena comprada fica para uma etapa futura como relíquia geral da Loja.
- O debug bypass deve ser somente uma condição de acesso em modo DEV, sem mutação do `SaveManager` nem persistência de progresso/recompensas de teste.
- A rota ótima usada para estrelas deve ser a menor rota válida que coleta as chaves necessárias e atravessa as portas.
