import { useState } from 'react'
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { hasSeenWelcome, markWelcomeSeen } from '@/lib/welcome'
import AuthLayout from '@/components/AuthLayout'
import WelcomePage from '@/pages/WelcomePage'
import { Button } from '@/components/ui/button'

type Screen = 'welcome' | 'login' | 'signup'

function traduzErro(message: string) {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (m.includes('already registered')) return 'Esse e-mail já está cadastrado. Tente entrar.'
  if (m.includes('password should be at least')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (m.includes('unable to validate email') || m.includes('invalid email')) return 'E-mail inválido.'
  if (m.includes('rate limit') || m.includes('security purposes')) {
    return 'Muitas tentativas em pouco tempo. Aguarde um instante e tente de novo.'
  }
  if (m.includes('failed to fetch') || m.includes('network')) {
    return 'Sem conexão com o servidor. Verifique sua internet.'
  }
  return message
}

// Campo com ícone e linha embaixo (a linha fica roxa quando o campo está em foco)
function Field({
  id,
  label,
  icon: Icon,
  type = 'text',
  value,
  onChange,
  autoComplete,
  placeholder,
  minLength,
  maxLength,
  hint,
}: {
  id: string
  label: string
  icon: LucideIcon
  type?: 'text' | 'email' | 'password'
  value: string
  onChange: (v: string) => void
  autoComplete?: string
  placeholder?: string
  minLength?: number
  maxLength?: number
  hint?: string
}) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-medium">
        {label}
      </label>
      <div className="flex items-center gap-3 border-b border-input py-2.5 transition-colors focus-within:border-primary">
        <Icon className="size-[18px] shrink-0 text-muted-foreground" />
        <span className="h-4 w-px shrink-0 bg-border" />
        <input
          id={id}
          type={isPassword && show ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          required
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
            className="shrink-0 text-muted-foreground"
          >
            {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        )}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function AuthForm({ mode, onSwitch }: { mode: 'login' | 'signup'; onSwitch: () => void }) {
  const isSignup = mode === 'signup'

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)

    if (isSignup) {
      if (displayName.trim().length < 2) return setError('O nome precisa ter pelo menos 2 letras.')
      if (password !== confirm) return setError('As senhas não coincidem.')
    }

    setBusy(true)

    if (isSignup) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: displayName.trim() } },
      })
      if (error) setError(traduzErro(error.message))
      // se o projeto exigir confirmação de e-mail, não vem sessão
      else if (!data.session) setInfo('Enviamos um link de confirmação para o seu e-mail.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) setError(traduzErro(error.message))
    }

    setBusy(false)
    // se deu certo, o useSession detecta a sessão e o App troca de tela sozinho
  }

  return (
    <AuthLayout variant="short">
      <form onSubmit={handleSubmit} className="flex flex-1 flex-col px-8 pb-10 pt-2">
        <h1 className="mb-8 text-4xl font-bold">{isSignup ? 'Cadastro' : 'Login'}</h1>

        <div className="flex flex-col gap-6">
          {isSignup && (
            <Field
              id="name"
              label="Nome"
              icon={User}
              value={displayName}
              onChange={setDisplayName}
              autoComplete="name"
              placeholder="Como os amigos vão te ver"
              minLength={2}
              maxLength={40}
            />
          )}

          <Field
            id="email"
            label="Email"
            icon={Mail}
            type="email"
            value={email}
            onChange={setEmail}
            autoComplete="email"
            placeholder="seu@email.com"
          />

          <Field
            id="password"
            label="Senha"
            icon={Lock}
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            placeholder="••••••••"
            minLength={6}
            hint={isSignup ? 'Mínimo de 6 caracteres.' : undefined}
          />

          {isSignup && (
            <Field
              id="confirm"
              label="Confirmar senha"
              icon={Lock}
              type="password"
              value={confirm}
              onChange={setConfirm}
              autoComplete="new-password"
              placeholder="••••••••"
              minLength={6}
            />
          )}
        </div>

        <div className="mt-auto flex flex-col gap-4 pt-10">
          {error && <p className="text-center text-sm text-red-500">{error}</p>}
          {info && <p className="text-center text-sm text-muted-foreground">{info}</p>}

          <Button type="submit" disabled={busy} className="h-[52px] w-full rounded-xl text-base font-semibold">
            {busy ? 'Aguarde...' : isSignup ? 'Criar conta' : 'Entrar'}
          </Button>

          <p className="text-center text-sm font-medium text-muted-foreground">
            {isSignup ? 'Já tem uma conta? ' : 'Novo por aqui? '}
            <button type="button" onClick={onSwitch} className="font-semibold text-primary">
              {isSignup ? 'Entre aqui' : 'Cadastre-se.'}
            </button>
          </p>
        </div>
      </form>
    </AuthLayout>
  )
}

// Quem nunca viu a boas-vindas começa nela e segue para o cadastro.
// Quem já viu cai direto no login.
export default function AuthPage() {
  const [screen, setScreen] = useState<Screen>(() => (hasSeenWelcome() ? 'login' : 'welcome'))

  if (screen === 'welcome') {
    return (
      <WelcomePage
        onContinue={() => {
          markWelcomeSeen()
          setScreen('signup')
        }}
      />
    )
  }

  return (
    <AuthForm
      key={screen}
      mode={screen}
      onSwitch={() => setScreen(screen === 'login' ? 'signup' : 'login')}
    />
  )
}