# Validade pendente de prorrogação

Issue #14. Mudança tecnicamente necessária para o contrato aditivo da importação oficial (backend #108).

PENDING_EXTENSION é uma situação própria de vínculo e validade. O Portal mostra “Pendente prorrogação” no perfil e na carteirinha, e explica o bloqueio enquanto a Secretaria regulariza a validade. O QR continua dependendo da elegibilidade informada pelo backend. Ausência de data em vínculo pendente não significa validade indeterminada.

Não foram alterados CSS, orientação, dimensões, cores, imagens ou efeito flip. A mudança é restrita ao contrato tipado e apresentação textual. O backend permanece responsável pelo cálculo de elegibilidade e pela validação pública.

Teste dedicado: node tests/pending-validity.browser.mjs, com build VITE_API_BASE_URL=http://localhost:3099. Exercita perfil, flip, texto e ausência de QR em 320/390/768/1440 px, usando API simulada e dados fictícios. Regressões existentes: npm run test:browser, npm run test:home-flip e npm run test:cache. Também executar npm run build e npm run lint.

Entrega em PR Draft, sem merge nem hospedagem nova. Integrar backend primeiro; Secretaria e Portal depois da aprovação da equipe. Evidências automatizadas não substituem homologação visual/funcional.
