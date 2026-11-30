import Mascot from '@/components/Mascot'

// Topo roxo com linhas topográficas, mascote e a onda que desce para o conteúdo.
// "tall" = tela de boas-vindas (topo grande); "short" = login e cadastro.
export default function AuthLayout({
  variant = 'short',
  children,
}: {
  variant?: 'tall' | 'short'
  children: React.ReactNode
}) {
  const tall = variant === 'tall'

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background font-auth">
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-hero ${
          tall ? 'h-[52vh] min-h-[340px]' : 'h-[34vh] min-h-[230px]'
        }`}
      >
        <img
          src="/topo.svg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <Mascot className={`relative z-10 -mt-6 h-auto ${tall ? 'w-44' : 'w-36'}`} />

        <svg
          viewBox="0 0 420 120"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute -bottom-px left-0 h-16 w-full text-background"
        >
          <path
            d="M0,22 C40,2 90,0 150,22 C230,52 300,100 420,92 L420,120 L0,120 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {children}
    </div>
  )
}