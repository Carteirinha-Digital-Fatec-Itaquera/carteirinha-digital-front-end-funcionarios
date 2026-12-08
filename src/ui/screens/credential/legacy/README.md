# Design legado da carteirinha de funcionários

EmployeeCard.legacy.tsx preserva a implementação anterior inteira como comentários de linha. card.legacy.css contém apenas comentários CSS válidos. Nenhum dos arquivos é importado pela aplicação.

Para recuperar o modelo, faça uma branch de revisão, remova os prefixos de comentário do TSX e restaure os delimitadores CSS sanitizados. Compare os contratos e as regras de elegibilidade com a versão corrente antes de substituir CredentialScreens.tsx e card.module.css. Preserve as telas de QR e verificação e execute build, lint e testes. Não importe estes snapshots como componentes ativos.

Referência visual atual: frontend de alunos main f04e3a0c39d167986125b6713c8d067ee04d5226. Somente a estrutura visual foi reproduzida; autenticação, fotografia privada, validade e QR continuam próprios de funcionários.
