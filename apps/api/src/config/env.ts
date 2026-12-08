import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const esquema = z.object({
  OLHOVIVO_TOKEN: z
    .string({ error: 'é obrigatório' })
    .trim()
    .min(1, 'está vazio'),
  PORT: z.coerce
    .number({ error: 'deve ser um número' })
    .int('deve ser um número inteiro')
    .min(1, 'deve estar entre 1 e 65535')
    .max(65535, 'deve estar entre 1 e 65535')
    .default(3333),
});

export type Env = z.infer<typeof esquema>;

/** Lê apps/api/.env (se existir) e valida. Variáveis já definidas no ambiente têm prioridade. */
export function carregarEnv(): Env {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== 'ENOENT') throw erro;
  }

  const resultado = esquema.safeParse(process.env);
  if (!resultado.success) {
    const problemas = resultado.error.issues
      .map((i) => `  - ${i.path.join('.')} ${i.message}`)
      .join('\n');
    console.error(
      `Configuração inválida:\n${problemas}\n\nCopie apps/api/.env.example para apps/api/.env e preencha os valores.`,
    );
    process.exit(1);
  }
  return resultado.data;
}
