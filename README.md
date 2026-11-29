# Maria Cubista: Rumo ao Show 🛼🎄

Jogo 3D de Natal feito de presente para a Maria Clara (@mariacubista): 10 anos sobre rodas.
Roda no navegador (celular e PC), sem build: HTML + JavaScript (módulos ES) + Three.js r160 local em `lib/`.

## Como rodar
- Online: GitHub Pages (branch `main`, pasta raiz).
- Local: precisa de um servidor (ex.: Live Server no VS Code). Abrir o `index.html` direto (`file://`) não funciona.

## Estrutura
| Arquivo | O que faz |
|---|---|
| `index.html` | Telas (menu, HUD, cartões, diálogos, foto, créditos) |
| `css/style.css` | Visual da interface, responsivo |
| `js/main.js` | Renderizador, menu com personalização, troca de cenas (`game.goto`) |
| `js/journey.js` | Corrida pelos 5 trechos de Santos (Casa → Gonzaga → Canal 4 → Praiamar → Rebouças) |
| `js/reboucas.js` | Chegada: fila, selfie com a Duda, Rabugento furando a fila |
| `js/show.js` | Show no ginásio, minigame de ritmo, final, foto da equipe e créditos |
| `js/characters.js` | Maria, equipe, Rabugento Verde, Caramelo, Duda, público |
| `js/props.js` | Cenários e trechos da cidade, ginásio Rebouças |
| `js/audio.js` | Músicas e efeitos sintetizados (Web Audio) |
| `js/ui.js`, `js/fx.js`, `js/util.js` | Balões/HUD, efeitos (confete, neve), utilitários |

## Atalhos de teste
Adicione ao link: `?cena=run&trecho=0..4`, `?cena=fila`, `?cena=show` ou `?cena=final`.
