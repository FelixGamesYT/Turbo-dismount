# felixGames — Plataforma 3D Multiplataforma (HTML5 + Android APK)

Plataforma independente com **dois jogos 3D completos e offline**, renderizados com **Three.js + WebGL**, física 3D **Rapier.js**, áudio procedural **Web Audio API**, controles para PC e dispositivos móveis (multitouch) e modo **Tela Cheia / Imersivo** em todas as telas.

---

## Jogos Inclusos

### 1. DISMOUNTING CARS
- **Tecnologias:** Three.js + WebGL + Rapier.js (`@dimforge/rapier3d-compat`).
- **8 Veículos Únicos:** Compacto Urbano, Sedan Executivo, Super Esportivo, Clássico 1968, Picape 4x4, Caminhão Pesado, Buggy Duna e Fórmula Turbo.
- **Personagem Ragdoll Articulado:** Boneco branco de teste de colisão com 15 segmentos físicos conectados por juntas esféricas Rapier.
- **Destruição:** Para-choques, capô, portas e rodas destacáveis como corpos rígidos independentes, estilhaçamento estilizado do para-brisa, fumaça de motor e faíscas.
- **4 Mapas 3D:** `CITY MAYHEM`, `NIGHT RUSH`, `DESTRUCTION ARENA` (com braço giratório cinemático) e `DESERT CHAOS`.
- **5 Modos de Jogo:** `DESTRUCTION`, `CHALLENGE`, `RACE` (7 checkpoints), `SANDBOX` e `FREE MODE`.
- **Sistemas:** Garagem com pintura/turbo/suspensão, 5 câmeras, Câmera Lenta (`T`), Replay com timeline, recordes salvos no `localStorage`, teclas configuráveis no PC e volante + pedais multitouch no celular.

### 2. COLD TRACE
- **Gênero:** Terror psicológico em primeira pessoa (3D Three.js + WebGL).
- **História e IA Antagonista:** Desperte na Cela B-4 do Complexo Subterrâneo **Érebo-9**, vigiado pela IA **ARIA-9** (3 personalidades progressivas: Fria/Calculista, Manipuladora/Provocadora e Curiosa/Imprevisível).
- **Exploração e Colisões:** Cela B-4, Corredor Alpha, Depósito/Manutenção, Ala de Laboratórios, Sala de Observação, Sala de Controle, Cofre de Servidores, Núcleo Experimental, Elevador e Sala Secreta.
- **Puzzles:** Restauração de fusível/disjuntor, alinhamento de circuito elétrico, teclados de senha (Sala de Controle `4729` e Painel Secreto `809`), terminal de sobreposição e desligamento do Núcleo.
- **Extras:** Áudio ambiente e voz sintetizada, legendas, inventário e documentos colecionáveis, salvamento (Novo Jogo / Continuar), idiomas **PT-BR** e **EN**, Pointer Lock no PC e joystick esquerdo + câmera por toque direito simultâneo no celular.

---

## Controles

### PC
- **Dismounting Cars:** `WASD` ou `Setas` dirigir | `Espaço` freio de mão | `E` ejetar boneco | `C` câmera | `T` câmera lenta | `R` reiniciar | `ESC` pausar | Arraste do mouse gira câmera.
- **COLD TRACE:** `WASD` mover | `Mouse` olhar (Pointer Lock) | `Shift` correr | `E` interagir | `F` lanterna | `Tab`/`I` inventário e documentos | `ESC` pausar.

### Celular / Tablet / APK Android
- Controles **multitouch** completos na tela (volante + pedais no Dismounting Cars; joystick esquerdo + arraste direito + botões no COLD TRACE).

---

## Execução Local (Web) e Compilação Android

### Rodar versão Web localmente (offline)
Como o projeto utiliza módulos ES (`type="module"`) e WASM do Rapier3D, sirva a pasta `felixGames/` por qualquer servidor HTTP estático:
```bash
cd felixGames
python3 -m http.server 8080
# Abra http://localhost:8080 no navegador
```

### Compilar o APK Android (Gradle)
O projeto Android nativo com WebView em **Modo Imersivo Sticky (Tela Cheia Total)** encontra-se pronto na raiz do projeto Gradle e espelhado para entrega:
```bash
gradle assembleDebug
# APK gerado em: app/build/outputs/apk/debug/app-debug.apk
```
Para empacotar com Capacitor CLI:
```bash
cd felixGames
npm install
npx cap sync android
```
