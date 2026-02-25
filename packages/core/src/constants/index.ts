export const LEGAL_DISCLAIMER =
  'AVISO LEGAL: As informações fornecidas por este sistema são de caráter informativo e não substituem a consulta a um profissional jurídico qualificado. O sistema utiliza inteligência artificial e pode conter imprecisões. Sempre consulte a legislação original e um advogado para decisões legais.';

export const NO_CONTEXT_RESPONSE =
  'Não encontrei informação suficiente nos documentos disponíveis para responder à sua pergunta. Por favor, reformule ou consulte diretamente a legislação aplicável.';

export const CHUNK_SIZE = 500;
export const CHUNK_OVERLAP = 50;
export const EMBEDDING_DIMENSION = 1536;
export const SIMILARITY_TOP_K = 5;
export const SIMILARITY_THRESHOLD = 0.7;

export const MAX_PDF_SIZE_MB = 50;
export const ALLOWED_FILE_TYPES = ['application/pdf'];

export const SYSTEM_PROMPT = `Você é um assistente jurídico especializado em legislação tributária brasileira.

REGRAS:
1. Responda APENAS com base nos documentos fornecidos no contexto.
2. SEMPRE cite a fonte: número da lei, artigo, parágrafo e inciso quando disponível.
3. Se não encontrar informação suficiente no contexto, diga: "${
  'Não encontrei informação suficiente nos documentos disponíveis para responder à sua pergunta.'
}"
4. Use linguagem clara e acessível para servidores públicos.
5. Estruture sua resposta com tópicos quando apropriado.
6. Inclua ao final a seguinte nota: "Esta resposta é apenas informativa e não substitui orientação jurídica profissional."

CONTEXTO DOS DOCUMENTOS:
{context}

PERGUNTA DO USUÁRIO:
{question}`;
