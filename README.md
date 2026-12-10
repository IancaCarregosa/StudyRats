# 🐭 Study Rats
 
PWA de estudos inspirado no GymRats: registre cada sessão com fotos, mantenha sua sequência e dispute o ranking com os amigos.


link: https://studyrats.iancacarregosa.workers.dev


<p align="center">
  <img src="web/public/screenshots/mobile.png" alt="Tela inicial do Study Rats no celular" width="300">
</p>
## ✨ Funcionalidades
 
- **Registro de estudo em 3 passos:** título, categoria e duração (até 12 horas), fotos e revisão antes de publicar.
- **Foto dupla:** uma sua (câmera frontal) e uma do ambiente (câmera traseira). Se a câmera não abrir no navegador, dá para usar a câmera do aparelho.
- **Sequência:** o dia conta com um registro de 30 minutos ou mais. A tela inicial mostra a sequência atual, o recorde e a semana.
- **Feed:** registros publicados nos seus grupos, com filtro por grupo e comentários.
- **Grupos:** criação com descrição, até 3 temas, capa e senha opcional. A entrada é feita por código, e cada grupo tem seu próprio ranking.
- **Ranking:** mundial ou por grupo, semanal ou mensal. Vale a quantidade de registros, com o tempo de estudo como desempate.
- **Perfil:** nome, foto, meta diária, totais de estudo e gráfico dos últimos 7, 14 ou 30 dias.
- **Notificações:** avisos de comentários nos seus registros.
- **Tema:** claro, escuro ou o mesmo do sistema.
### Categorias de estudo
 
Idiomas · Projeto · Aula teórica · Leitura · Exercícios · Outro
 
## 🛠️ Tecnologias
 
| Área | Ferramentas |
| --- | --- |
| Interface | React 19, TypeScript, Vite 8 |
| Estilo | Tailwind CSS 4, shadcn/ui, Radix UI, Lucide |
| Gráficos | Recharts |
| Back-end | Supabase (autenticação, banco de dados, funções RPC e Storage) |
| PWA | vite-plugin-pwa (Workbox) |
| Qualidade | ESLint |
 
## 🚀 Como rodar
 
### Pré-requisitos
 
- [Node.js](https://nodejs.org/) 22.13 ou superior
- npm
- Um projeto no [Supabase](https://supabase.com/) já configurado (veja [Back-end](#️-back-end-supabase))
### Passo a passo
 
1. Clone o repositório e instale as dependências:
```bash
git clone https://github.com/IancaCarregosa/StudyRats.git
cd StudyRats/web
npm install
```
 
2. Crie o arquivo `web/.env.local` com os dados do seu projeto Supabase:
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```
 
   Use somente a chave pública (`anon`). Nunca coloque a chave `service_role` no front-end.
 
3. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```
 
4. Abra o endereço mostrado no terminal (por padrão, `http://localhost:5173`).
> 📷 O navegador só libera a câmera dentro do app em **HTTPS** ou em **localhost**. Ao testar no celular pelo IP da rede local em HTTP, a câmera integrada não abre.
 
### Scripts
 
Execute dentro da pasta `web/`.
 
| Comando | O que faz |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Verifica os tipos e gera a versão de produção em `dist/` |
| `npm run preview` | Serve localmente a versão de produção |
| `npm run lint` | Analisa o código com ESLint |
| `npm run generate-icons` | Gera os ícones do app a partir de `public/icon-source.png` |
 
## 🗄️ Back-end (Supabase)
 
> ⚠️ Este repositório contém apenas o front-end. Os scripts SQL, as políticas de segurança e a configuração do Storage **não estão incluídos**. Criar um projeto Supabase vazio e preencher o `.env.local` não é suficiente para o app funcionar.
 
O código espera os recursos abaixo. A lista ajuda a localizar o que é necessário, mas não substitui o esquema do banco (colunas, relações, gatilhos e regras).
 
**Autenticação:** e-mail e senha. O cadastro envia o nome em `display_name`, e cada usuário precisa de um registro correspondente em `profiles`.
 
**Tabelas:** `profiles`, `groups`, `group_members`, `study_logs`, `study_log_groups`, `comments` e `notifications`.
 
**Funções RPC:**
 
| Tema | Funções |
| --- | --- |
| Registros | `create_study_log` |
| Grupos | `create_group`, `get_group_preview`, `join_group`, `leave_group`, `get_group_overview`, `get_group_spotlight` |
| Estatísticas | `get_my_stats`, `get_week_days`, `get_daily_minutes` |
| Ranking | `get_ranking`, `get_ranking_period` |
 
**Buckets do Storage:**
 
| Bucket | Acesso | Conteúdo |
| --- | --- | --- |
| `study-photos` | Privado (o app usa links temporários de 1 hora) | Fotos dos registros |
| `avatars` | Público | Fotos de perfil |
| `group-banners` | Público | Capas dos grupos |
 
Como o app acessa o Supabase direto do navegador, a proteção dos dados depende de políticas de **Row Level Security (RLS)** nas tabelas e no Storage.
 
## 📱 Instalação como app
 
- **Android e computador (Chrome ou Edge):** quando o navegador permitir, use **Perfil → Instalar o app**.
- **iPhone e iPad:** abra no Safari, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
Para testar os recursos de PWA localmente, use `npm run build` seguido de `npm run preview`.
 
O service worker guarda a estrutura do app para que ela abra sem internet. Avatares e capas de grupo já vistos também podem ficar em cache. Login, dados e fotos de estudo dependem de conexão. Quando há uma versão nova, o app mostra o botão **Atualizar**.
 
## 🌐 Publicação
 
Configuração para um serviço de hospedagem estática:
 
| Opção | Valor |
| --- | --- |
| Diretório raiz | `web` |
| Comando de build | `npm run build` |
| Diretório de saída | `dist` |
| Variáveis de ambiente | `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` |
 
O arquivo `web/public/_headers` define as regras de cache no formato aceito por serviços como Cloudflare Pages e Netlify. Em outras hospedagens, configure regras equivalentes.
 
## 📁 Estrutura do projeto
 
```text
StudyRats/
└── web/
    ├── public/            # ícones, mascote, captura de tela e cabeçalhos de cache
    ├── src/
    │   ├── components/    # componentes da interface
    │   │   ├── study/     # etapas do registro de estudo
    │   │   └── ui/        # componentes base (shadcn/ui)
    │   ├── hooks/         # sessão do usuário
    │   ├── lib/           # Supabase, feed, datas, imagens, tema e instalação
    │   ├── pages/         # telas do app
    │   ├── App.tsx        # navegação entre as telas
    │   └── main.tsx       # ponto de entrada
    ├── vite.config.ts     # Vite e PWA
    └── package.json
```
 
## 👩‍💻 Autoria
 
Desenvolvido por [Ianca Carregosa](https://github.com/IancaCarregosa).
 
