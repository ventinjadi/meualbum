# Álbum das Conquistas
Álbum de figurinhas estilo Panini para as conquistas do ano, em PWA. Cada meta vira um espaço numerado e vazio na página da sua área (Eu, Corpo & Saúde, Estudo, Dinheiro…). Quando você conquista, cola a figurinha (uma imagem feita na IA ou uma foto), com data, um comentário e a opção de figurinha brilhante. As páginas e o álbum vão se completando.

- Estante com um álbum por ano, capa com progresso.
- Sumário com últimas conquistas e o andamento de cada página.
- Modo de edição: criar e excluir páginas, renomear, mudar cores, adicionar, mover e excluir espaços.
- Imagens reduzidas no aparelho; a miniatura da figurinha respeita o enquadramento escolhido.

Dados: Supabase Auth com RLS por usuário nas tabelas `mural_albuns` (páginas e metas) e `mural_figurinhas` (uma linha por figurinha). Nenhuma imagem ou meta é publicada no repositório.

Publicação: Settings > Pages > Deploy from a branch > main / (root). Para entrar com Google, autorize https://ventinjadi.github.io/Mural/ e https://ventinjadi.github.io/Mural/index.html em Supabase Auth > URL Configuration > Redirect URLs.
