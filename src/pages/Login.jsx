import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Alert, Button, Campo, Carregando, classeInput } from '../components/ui';
import { mensagemErro } from '../lib/erros';

export default function Login() {
  const { session, carregando, entrar } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (carregando) return <Carregando />;
  if (session) return <Navigate to={location.state?.de?.pathname || '/'} replace />;

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
    } catch (err) {
      setErro(mensagemErro(err));
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 p-4">
      <div className="mb-6 text-center text-white">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/15 text-lg font-black">5x2</div>
        <h1 className="text-2xl font-extrabold tracking-wide">ESCALA GERENCIAL 5x2</h1>
        <p className="mt-1 text-sm text-navy-100">Gestão de escalas e cobertura de gestores</p>
      </div>
      <form onSubmit={enviar} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-bold text-navy-900">Acesso administrativo</h2>
        {erro && <Alert tipo="erro">{erro}</Alert>}
        <Campo rotulo="E-mail" htmlFor="login-email">
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className={classeInput}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </Campo>
        <Campo rotulo="Senha" htmlFor="login-senha">
          <input
            id="login-senha"
            type="password"
            autoComplete="current-password"
            className={classeInput}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </Campo>
        <Button type="submit" className="w-full" tamanho="lg" carregando={enviando}>
          Entrar
        </Button>
      </form>
    </div>
  );
}
