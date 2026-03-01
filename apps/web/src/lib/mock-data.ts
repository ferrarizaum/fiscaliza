import { LEGAL_DISCLAIMER } from '@fiscaliza/core';

export const MOCK_USER = {
  userId: 'mock-user-001',
  username: 'maria.silva',
  email: 'maria.silva@fazenda.gov.br',
};

export const MOCK_PROFILE = {
  id: 'mock-user-001',
  email: 'maria.silva@fazenda.gov.br',
  name: 'Maria Silva',
  role: 'admin',
  city: 'São Paulo',
  state: 'SP',
  department: 'Secretaria da Fazenda',
  consentGiven: true,
  createdAt: '2025-01-15T10:00:00Z',
};

export const MOCK_DOCUMENTS = [
  {
    id: 'doc-001',
    title: 'Lei Complementar 116/2003 - ISS',
    description: 'Dispõe sobre o Imposto Sobre Serviços de Qualquer Natureza.',
    s3Key: 'documents/lc-116-2003.pdf',
    scopeLevel: 'federal',
    lawNumber: 'LC 116/2003',
    status: 'ready',
    pageCount: 42,
    createdAt: '2025-02-01T08:00:00Z',
  },
  {
    id: 'doc-002',
    title: 'Código Tributário Nacional - CTN',
    description: 'Lei 5.172/1966 - Dispõe sobre o Sistema Tributário Nacional.',
    s3Key: 'documents/ctn.pdf',
    scopeLevel: 'federal',
    lawNumber: 'Lei 5.172/1966',
    status: 'ready',
    pageCount: 96,
    createdAt: '2025-02-05T14:30:00Z',
  },
  {
    id: 'doc-003',
    title: 'Lei Estadual 6.374/1989 - ICMS São Paulo',
    description: 'Dispõe sobre a instituição do ICMS no Estado de São Paulo.',
    s3Key: 'documents/icms-sp.pdf',
    scopeLevel: 'state',
    scopeState: 'SP',
    lawNumber: 'Lei 6.374/1989',
    status: 'ready',
    pageCount: 78,
    createdAt: '2025-02-10T09:15:00Z',
  },
  {
    id: 'doc-004',
    title: 'Decreto 46.655/2002 - ITCMD São Paulo',
    description: 'Regulamenta o ITCMD no Estado de São Paulo.',
    s3Key: 'documents/itcmd-sp.pdf',
    scopeLevel: 'state',
    scopeState: 'SP',
    lawNumber: 'Decreto 46.655/2002',
    status: 'ready',
    pageCount: 31,
    createdAt: '2025-02-12T16:00:00Z',
  },
  {
    id: 'doc-005',
    title: 'Lei Municipal 14.107/2005 - ISS São Paulo',
    description: 'Processo administrativo fiscal do ISS no município de São Paulo.',
    s3Key: 'documents/iss-sp-muni.pdf',
    scopeLevel: 'municipal',
    scopeState: 'SP',
    scopeCity: 'São Paulo',
    lawNumber: 'Lei 14.107/2005',
    status: 'processing',
    createdAt: '2025-02-20T11:00:00Z',
  },
];

export const MOCK_REVIEWS = [
  {
    id: 'rev-001',
    userId: 'mock-user-001',
    originalFileName: 'relatorio-fiscal-2025.pdf',
    originalS3Key: 'review-uploads/relatorio-fiscal-2025.pdf',
    correctedS3Key: 'review-corrected/relatorio-fiscal-2025-corrigido.pdf',
    status: 'completed',
    reviewReport: {
      summary: 'O documento apresenta 4 problemas: 2 erros gramaticais, 1 inconsistência de formatação e 1 referência legal incorreta.',
      correctedFullText: 'Texto corrigido do relatório fiscal...',
      totalIssues: 4,
      issues: [
        {
          type: 'grammar',
          severity: 'error',
          description: 'Concordância verbal incorreta',
          original: 'Os impostos devidos foi calculado',
          corrected: 'Os impostos devidos foram calculados',
          page: 2,
        },
        {
          type: 'grammar',
          severity: 'warning',
          description: 'Uso incorreto de crase',
          original: 'referente a alíquota de ISS',
          corrected: 'referente à alíquota de ISS',
          page: 3,
        },
        {
          type: 'formatting',
          severity: 'info',
          description: 'Numeração de artigo inconsistente',
          original: 'Art 5o',
          corrected: 'Art. 5º',
          page: 1,
        },
        {
          type: 'legal_reference',
          severity: 'error',
          description: 'Referência legal incorreta — o artigo citado não corresponde ao conteúdo',
          original: 'conforme Art. 12 da LC 116/2003',
          corrected: 'conforme Art. 3º da LC 116/2003',
          page: 4,
        },
      ],
      legalReferences: [
        {
          documentTitle: 'Lei Complementar 116/2003 - ISS',
          lawNumber: 'LC 116/2003',
          excerpt: 'Art. 3º — O serviço considera-se prestado e o imposto devido no local do estabelecimento prestador...',
        },
      ],
    },
    pageCount: 5,
    createdAt: '2025-02-22T10:00:00Z',
    completedAt: '2025-02-22T10:05:00Z',
  },
  {
    id: 'rev-002',
    userId: 'mock-user-001',
    originalFileName: 'parecer-tributario-icms.pdf',
    originalS3Key: 'review-uploads/parecer-tributario-icms.pdf',
    status: 'reviewing',
    pageCount: 12,
    createdAt: '2025-02-23T14:30:00Z',
  },
  {
    id: 'rev-003',
    userId: 'mock-user-001',
    originalFileName: 'nota-tecnica-itcmd.pdf',
    originalS3Key: 'review-uploads/nota-tecnica-itcmd.pdf',
    status: 'error',
    errorMessage: 'Não foi possível extrair texto do documento. Verifique se o PDF contém texto legível.',
    createdAt: '2025-02-21T09:00:00Z',
  },
];

export const MOCK_CONVERSATIONS = [
  {
    id: 'conv-001',
    title: 'Alíquota ISS para serviços de TI',
    createdAt: '2025-02-20T14:00:00Z',
    updatedAt: '2025-02-20T14:05:00Z',
  },
  {
    id: 'conv-002',
    title: 'Base de cálculo ICMS importação',
    createdAt: '2025-02-18T09:30:00Z',
    updatedAt: '2025-02-18T09:45:00Z',
  },
  {
    id: 'conv-003',
    title: 'Isenção ITCMD doação',
    createdAt: '2025-02-15T16:00:00Z',
    updatedAt: '2025-02-15T16:20:00Z',
  },
];

export const MOCK_MESSAGES = [
  {
    id: 'msg-001',
    role: 'user' as const,
    content: 'Qual a alíquota do ISS para serviços de tecnologia da informação em São Paulo?',
    createdAt: '2025-02-20T14:00:00Z',
  },
  {
    id: 'msg-002',
    role: 'assistant' as const,
    content: `De acordo com a legislação vigente, os serviços de tecnologia da informação em São Paulo estão sujeitos às seguintes alíquotas de ISS:

## Alíquota Aplicável

A **alíquota do ISS para serviços de TI** no município de São Paulo é de **2% a 5%**, dependendo do tipo específico de serviço, conforme a **Lista de Serviços anexa à LC 116/2003**.

### Serviços Específicos:

1. **Desenvolvimento de software sob encomenda** (item 1.04): alíquota de **2%**
2. **Licenciamento de software** (item 1.05): alíquota de **2%**
3. **Processamento de dados** (item 1.03): alíquota de **5%**
4. **Consultoria em TI** (item 1.07): alíquota de **5%**

### Fundamentação Legal:
- **Art. 4º da LC 116/2003**: Define a lista de serviços tributáveis
- **Art. 3º da Lei Municipal 13.701/2003** de São Paulo: Estabelece as alíquotas por item de serviço

> **Nota importante**: Alguns serviços de TI podem se enquadrar em mais de um item da lista. Recomenda-se análise específica do contrato para determinação correta da alíquota.

---
_${LEGAL_DISCLAIMER}_`,
    sources: [
      {
        documentId: 'doc-001',
        documentTitle: 'Lei Complementar 116/2003 - ISS',
        chunkId: 'chunk-001',
        lawNumber: 'LC 116/2003',
        article: 'Art. 4º',
        excerpt:
          'A lista de serviços anexa, ainda que não constitua condição à incidência do imposto, define os serviços tributáveis pelo ISS...',
      },
      {
        documentId: 'doc-005',
        documentTitle: 'Lei Municipal 14.107/2005 - ISS São Paulo',
        chunkId: 'chunk-042',
        lawNumber: 'Lei 14.107/2005',
        article: 'Art. 3º',
        paragraph: '§ 1º',
        excerpt:
          'As alíquotas do Imposto sobre Serviços de Qualquer Natureza são as constantes da tabela a seguir...',
      },
    ],
    createdAt: '2025-02-20T14:02:00Z',
  },
];

export const MOCK_AUDIT_LOGS = [
  {
    id: 'log-001',
    userId: 'mock-user-001',
    userName: 'Maria Silva',
    userEmail: 'maria.silva@fazenda.gov.br',
    action: 'chat_query',
    queryText: 'Qual a alíquota do ISS para serviços de TI?',
    ipAddress: '200.195.10.42',
    timestamp: '2025-02-20T14:00:00Z',
  },
  {
    id: 'log-002',
    userId: 'mock-user-001',
    userName: 'Maria Silva',
    userEmail: 'maria.silva@fazenda.gov.br',
    action: 'document_created',
    queryText: 'Created document: Lei Municipal 14.107/2005',
    ipAddress: '200.195.10.42',
    timestamp: '2025-02-20T11:00:00Z',
  },
  {
    id: 'log-003',
    userId: 'mock-user-002',
    userName: 'João Santos',
    userEmail: 'joao.santos@prefeitura.sp.gov.br',
    action: 'chat_query',
    queryText: 'Como calcular a base de cálculo do ICMS na importação?',
    ipAddress: '189.43.112.8',
    timestamp: '2025-02-18T09:30:00Z',
  },
  {
    id: 'log-004',
    userId: 'mock-user-002',
    userName: 'João Santos',
    userEmail: 'joao.santos@prefeitura.sp.gov.br',
    action: 'profile_updated',
    queryText: '{"department":"Fiscal"}',
    ipAddress: '189.43.112.8',
    timestamp: '2025-02-17T15:22:00Z',
  },
  {
    id: 'log-005',
    userId: 'mock-user-003',
    userName: 'Ana Oliveira',
    userEmail: 'ana.oliveira@sefaz.sp.gov.br',
    action: 'consent_given',
    queryText: null,
    ipAddress: '177.88.201.55',
    timestamp: '2025-02-15T08:10:00Z',
  },
];

export function generateMockResponse(question: string): string {
  return `Com base nos documentos disponíveis na base legislativa, segue a análise sobre sua pergunta:

## Análise

A questão levantada — "*${question}*" — envolve aspectos da legislação tributária brasileira que podem variar conforme a esfera (federal, estadual ou municipal).

### Considerações Gerais:

1. **Competência Tributária**: De acordo com o **Art. 6º do CTN (Lei 5.172/1966)**, a atribuição constitucional de competência tributária compreende a competência legislativa plena.

2. **Princípio da Legalidade**: O **Art. 150, I da CF/88** estabelece que nenhum tributo será exigido ou aumentado sem que lei o estabeleça.

3. **Aplicação Local**: Para uma análise mais precisa, é necessário considerar a legislação específica do seu estado e município.

> Recomendo consultar a legislação específica ou um profissional jurídico para uma análise mais detalhada do seu caso concreto.

---
_${LEGAL_DISCLAIMER}_`;
}
