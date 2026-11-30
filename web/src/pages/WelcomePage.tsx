import { ArrowRight } from 'lucide-react'
import AuthLayout from '@/components/AuthLayout'

export default function WelcomePage({ onContinue }: { onContinue: () => void }) {
  return (
    <AuthLayout variant="tall">
      <div className="flex flex-1 flex-col px-8 pb-12 pt-4">
        <h1 className="text-4xl font-bold leading-tight">Bem vindo ao Study Rats</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Organize seus estudos, acompanhe seu progresso e celebre cada conquista.
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="mt-auto flex items-center gap-3 self-end pt-10"
        >
          <span className="text-sm font-medium">Continue</span>
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <ArrowRight className="size-5" />
          </span>
        </button>
      </div>
    </AuthLayout>
  )
}