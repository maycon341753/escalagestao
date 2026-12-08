/** Converte erros do Supabase/rede em mensagens claras em português. */
export function mensagemErro(erro) {
  const msg = erro?.message || String(erro || 'Erro desconhecido');
  if (/Invalid login credentials/i.test(msg)) return 'E-mail ou senha inválidos.';
  if (/Email not confirmed/i.test(msg)) return 'E-mail ainda não confirmado. Confirme o usuário no painel do Supabase.';
  if (erro?.code === '42501' || /row-level security|permission denied/i.test(msg))
    return 'Sem permissão para esta ação. Verifique se o seu usuário está cadastrado como administrador.';
  if (erro?.code === 'PGRST116') return 'Registro não encontrado ou sem permissão para alterá-lo.';
  if (erro?.code === '23505') return 'Já existe um registro com esses dados.';
  if (erro?.code === '23514') return 'Dados inválidos: verifique os campos preenchidos.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return 'Falha de conexão com o servidor. Verifique sua internet.';
  return msg;
}
