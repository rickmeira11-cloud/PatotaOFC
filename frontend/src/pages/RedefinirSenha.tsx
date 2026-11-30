import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabase"
import Logo from "../components/Logo"
import s from "./Login.module.css"

export default function RedefinirSenha() {
  const navigate = useNavigate()
  const [pronto, setPronto] = useState(false)
  const [senha, setSenha] = useState("")
  const [confirmarSenha, setConfirmarSenha] = useState("")
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [sucesso, setSucesso] = useState(false)

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "INITIAL_SESSION" && session)) {
        setPronto(true)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    if (senha.length < 6) { setErro("A senha precisa ter pelo menos 6 caracteres."); return }
    if (senha !== confirmarSenha) { setErro("As senhas não coincidem."); return }
    setCarregando(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    setCarregando(false)
    if (error) { setErro(error.message); return }
    setSucesso(true)
    setTimeout(() => navigate("/login"), 2000)
  }

  return (
    <div className={s.page}>
      <div className={s.logo}>
        <Logo size={160} />
      </div>

      <div className={s.card}>
        {!pronto ? (
          <div className={s.form} style={{ textAlign: "center" }}>
            <p style={{ color: "#666", fontSize: "0.88rem" }}>Abrindo link de recuperação...</p>
          </div>
        ) : sucesso ? (
          <div className={s.form} style={{ textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem" }}>✅</div>
            <p style={{ fontWeight: 700, fontSize: "1rem", color: "#111" }}>Senha redefinida!</p>
            <p style={{ color: "#666", fontSize: "0.88rem" }}>Redirecionando para o login...</p>
          </div>
        ) : (
          <form className={s.form} onSubmit={salvar}>
            <div style={{ textAlign: "center", paddingBottom: "0.25rem" }}>
              <p style={{ fontWeight: 700, color: "#111", fontSize: "0.95rem" }}>Nova senha</p>
            </div>
            <div>
              <label className={s.label}>Nova senha</label>
              <input className={s.input} type="password" value={senha} onChange={e => setSenha(e.target.value)} placeholder="Mínimo 6 caracteres" required minLength={6} autoComplete="new-password" />
            </div>
            <div>
              <label className={s.label}>Confirmar senha</label>
              <input className={s.input} type="password" value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} placeholder="Repita a senha" required minLength={6} autoComplete="new-password" />
            </div>
            {erro && <div className={s.erro}>{erro}</div>}
            <button className={s.btnPrimary} type="submit" disabled={carregando}>
              {carregando ? "Salvando..." : "Salvar nova senha"}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
