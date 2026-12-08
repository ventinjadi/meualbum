# Mural
Murais dos sonhos, moodboards, looks e painéis de inspiração em PWA, no estilo do Polyvore: uma tela livre onde você arrasta, gira, aumenta e empilha ilustrações flat (com cor ajustável), textos, post-its, amostras de cor, formas e fotos.

- Modelos prontos: Mural dos sonhos (8 áreas da vida), Colagem dos sonhos (corpo, estudo e dinheiro), Moodboard, Look, Painel de inspiração e Papel de parede.
- Listas com caixinhas de ✓, papel rasgado e faixas de título.
- Minhas figurinhas: suba imagens (ex.: ilustrações pintadas geradas por IA); o app tira o fundo liso e separa cada objeto no próprio aparelho, e elas ficam guardadas na tabela `mural_stickers` (RLS por usuário) para usar em qualquer mural.
- Formatos: retrato 4:5, celular 9:16, quadrado, paisagem 16:9 e A4.
- Exporta em PNG em alta resolução (no celular, abre o compartilhar para salvar na galeria).
- Fotos são reduzidas no aparelho antes de salvar.

Dados: Supabase Auth e tabela `mural_boards` (um mural por linha, com RLS por usuário). Nenhum mural ou foto é publicado no repositório.

Publicação: Settings > Pages > Deploy from a branch > main / (root). Para entrar com Google, autorize https://ventinjadi.github.io/Mural/ e https://ventinjadi.github.io/Mural/index.html em Supabase Auth > URL Configuration > Redirect URLs.
