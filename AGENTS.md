# Orientações para agentes — Fric.

Antes de alterar este projeto, leia [GUIA_DO_PROJETO.md](GUIA_DO_PROJETO.md). Ele contém o propósito, a arquitetura, os contratos, as decisões implementadas, a preparação de uma nova máquina, a validação e o prompt inicial integral.

- O MVP já existe. Continue a implementação; não recrie a solução ao ler as instruções históricas do apêndice.
- O pedido atual do usuário define a tarefa. Preserve o escopo simples e mobile first do Fric.
- Verifique o estado do Git e os arquivos envolvidos; preserve alterações locais do usuário.
- Mantenha os cálculos de impacto em `PurchaseImpactService` e as consultas financeiras restritas ao usuário autenticado.
- Não versionar credenciais, `.env`, bancos, dependências ou artefatos locais.
- Valide a mudança proporcionalmente ao risco. Não existe suíte de testes versionada; veja o checklist do guia.
- Atualize o guia quando mudar decisões, contratos ou comandos. O apêndice permanece como registro original.
- O `README.md` é a referência curta para executar a aplicação.
