// A tela de boas-vindas só aparece uma vez por aparelho.
const KEY = 'studyrats-welcome-seen'

export function hasSeenWelcome(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function markWelcomeSeen() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // sem localStorage: a tela volta a aparecer na próxima visita
  }
}