export default function ConfiguracaoPendente() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-extrabold text-navy-900">ESCALA GERENCIAL 5x2</h1>
        <p className="mt-3 text-sm text-slate-700">
          O Supabase ainda não foi configurado. Crie o arquivo <code className="font-mono font-semibold">.env.local</code> na raiz
          do projeto (use o <code className="font-mono">.env.example</code> como modelo) com:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-navy-900 p-3 text-xs text-white">
          {'VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co\nVITE_SUPABASE_ANON_KEY=sua-chave-anon-publica'}
        </pre>
        <p className="mt-3 text-sm text-slate-700">
          No Vercel, cadastre as mesmas variáveis em <strong>Settings → Environment Variables</strong> e faça um novo deploy.
          Depois, reinicie o servidor de desenvolvimento.
        </p>
      </div>
    </div>
  );
}
