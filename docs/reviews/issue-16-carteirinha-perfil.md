# Carteirinha e Meu Perfil — 08/12/2026

Issue #16. Branch feat/issue-16-carteirinha-perfil. Base main 7d74898dad64ffd9c3da90ddeb78e89af77cbff0. Entrega Draft, sem merge/deploy. Referência somente leitura: alunos main f04e3a0c39d167986125b6713c8d067ee04d5226.

## Frente e verso

A estrutura oficial foi reproduzida: 650×380 no desktop; 600×380 rotacionada -90° e escala .58 em 320/390. A regra .66 até 640 também é preservada. Mesma divisão de áreas, preservando o azul-petróleo original de funcionários (#005C6D) nas áreas que são vermelhas no aluno, conforme esclarecimento do solicitante. Logotipos idênticos byte a byte, fonte, foto 125px 3:4/borda, rodapés, QR de 70px no verso, flip de .7s e hint do modelo atual. O Portal permanece com sua identidade própria fora desta tela.

Na frente: foto aprovada, nome, funções, matrícula, validade, admissão e unidade. No verso: instituição, matrícula/admissão, validade/RG quando disponível, instruções e QR. Nenhum campo acadêmico inventado. A alteração herda o design do aluno, não a paleta vermelha. Os títulos funcionais completos continuam disponíveis abaixo. Campos extensos podem compactar a tipografia para caber; ausências têm fallback.

O CardFlip existente foi reutilizado, com classes opcionais e nomes acessíveis das faces. Clique/toque, Enter/Espaço, bloqueio de repetição, foco, face inativa inert/aria-hidden e preferência de movimento reduzido permanecem. O código visual não reavalia elegibilidade. Só mostra QR se credential.valid e URL de verificação funcional segura, sem erro atual de consulta. Funcionário expirado/arquivado/foto não aprovada continua bloqueado pela API própria. Não foram copiados os mecanismos de autenticação/QR/offline do aluno.

## Legado comentado

src/ui/screens/credential/legacy/EmployeeCard.legacy.tsx contém toda a implementação anterior como comentários de linha. card.legacy.css contém apenas comentários CSS válidos. README.md explica recuperação em branch própria. Nenhum snapshot é importado ou encontrado no bundle ativo.

## Perfil e foto privada

EmployeeProfile reutiliza StudentPhoto já adaptado ao Portal: avatar 112×112, placeholder e ampliação com modal/teclado. O caminho privado é derivado somente de approvedPhotoId do perfil autenticado; não usa URL pública do armazenamento nem exibe a tentativa pendente/rejeitada. Uma substituta rejeitada preserva a foto anterior aprovada quando o contrato a fornece. Demais campos e suporte são preservados.

usePhotoUrl/resourceCache existentes deduplicam o blob entre perfil/home/carteirinha; carregamento privado usa token e AbortSignal. Respostas tardias de sessão antiga são descartadas; logout/troca de sessão limpam o cache e revogam URLs. A retenção durante navegação é deliberada para reutilização, com descarte por sessão e invalidação de fotografia. Nenhuma nova API foi criada. Perfil sem foto e falhas mostram placeholder.

## Evidência comparativa

Capturas reais de navegador com fixtures fictícias em evidencias/carteirinha-perfil: aluno/funcionário frente e verso em 320/390/768/1440 (16 imagens), perfil nas quatro larguras e estados de foto. metrics.json registra medidas e estilos. Em todas as quatro larguras, x/y/largura/altura do viewport, faces, blocos, foto, QR e rodapé coincidiram com o aluno (deltas 0px nos elementos medidos). São comparações geométricas e inspeção das capturas, não igualdade pixel a pixel dos textos diferentes. A validação visual final pertence ao solicitante.

## Testes

Build/TypeScript e lint alterado aprovados. Cache: 9 testes aprovados. Playwright comparativo aprovado: dimensões/posições e paletas próprias (azul do funcionário, vermelho do aluno), frente/verso, teclado/toque, perfil 112px e ausência de overflow nas quatro larguras. Estados aprovado/pendente/rejeitado/substituta rejeitada/ausente/erro/expirado/renovado/campos ausentes; ampliação, troca de sessão, sessão revogada, nenhum reaproveitamento da foto antiga e uma única requisição privada entre perfil/home/carteirinha.

Componente CardFlip isolado: clique, teclado, foco, repetição, faces e reduced-motion normal/reduzido aprovados. Fixtures antigas de UX/regressão foram alinhadas para que approvedPhotoId do perfil corresponda ao conteúdo aprovado do endpoint de fotos; o novo perfil expôs a inconsistência desses mocks, não uma requisição duplicada real. As expectativas visuais antigas passaram a exigir a foto à esquerda, cover e dimensões/orientação oficiais.

Os fluxos de Portal são validados com API simulada. Não se declara homologação de integração real de autenticação/fotos/suporte por esses mocks. A integração Nest/PostgreSQL de restauração foi validada separadamente no backend/Secretaria. Sem contas/fotos/mensagens reais.

Regressões finais adicionais aprovadas: Home/flip em 320/375/390/430/768/1440, UX em 390/1440 com zero requisições privadas adicionais ao retornar do perfil e teste completo do Portal em 390/768/1440 (autenticação/primeiro acesso, foto, solicitações, erros e isolamento simulados). Após o esclarecimento de paleta, build/TypeScript/lint e comparação completa foram revalidados com azul-petróleo.

## VS Code e comandos

Abra a pasta/branch, npm ci. Configure VITE_API_BASE_URL=http://localhost:3099 e execute npm run build -- --mode test. npm run lint; npm run test:cache; npm run test:components; npm run test:home-flip; npm run test:ux; npm run test:browser.

Para comparação, obtenha a main de alunos indicada em pasta separada, npm ci e build com VITE_API_URL=http://localhost:3099. Não faça alterações funcionais nem PR no aluno. Configure STUDENT_REFERENCE_DIR com a pasta dessa referência e opcional PARITY_EVIDENCE_DIR. Execute npm run test:card-profile. Instale Chromium pelo Playwright se necessário, ou informe PLAYWRIGHT_BROWSERS_PATH. Os scripts interceptam a API com fixtures e bloqueiam origens externas. Não aponte testes de escrita para produção.

## Dependências e limitações

Backend PR #116 introduz REVIEW_REQUIRED mantendo a elegibilidade; o contrato tipado do Portal foi sincronizado. Secretaria PR #99 depende do preview do backend. Ordem futura recomendada: backend/migration, Secretaria e Portal. Há avisos de tamanho dos bundles preexistentes; não houve refatoração de carregamento fora do escopo. As issues permanecem abertas para revisão. Nenhuma hospedagem Vercel foi configurada.
