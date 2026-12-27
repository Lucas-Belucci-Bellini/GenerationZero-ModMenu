[Português (Brasil)](README.md) · **English**

<p align="center">
  <img src="docs/aurora-gz.svg" alt="Aurora GZ showing the in-game menu pages in Brazilian Portuguese" width="100%">
</p>

# Aurora GZ 1.1

[**Download Aurora GZ 1.1 for Windows x64**](https://github.com/Lucas-Belucci-Bellini/GenerationZero-ModMenu/releases/download/v1.1/Aurora-GZ-v1.1-win64.zip) · [Release notes](RELEASE-1.1.md)

Aurora GZ is an in-game mod menu for the **Steam version of Generation Zero**. Press **F5** in a solo game to open it. The menu starts in Brazilian Portuguese.

**Switch to English** → Press **F5 → Configurações → Idioma / Language → English**. To switch back, use **Settings → Idioma / Language → Português (Brasil)**. Your choice is saved automatically. Names supplied by the game follow its own language settings.

[Installation](#installation) · [Controls](#controls) · [Menu guide](#menu-guide) · [Items](#items) · [Save backups](#save-backups) · [Test results](#test-results) · [Build from source](#build-from-source)

> [!WARNING]
> **Back up your saves before using Aurora.** Items, equipment quality, points, level and XP can persist after you remove the mod. Use it only in solo play. Aurora does not automatically block multiplayer.

## Installation

1. Close Generation Zero. Copy your entire `Documents\Avalanche Studios\GenerationZero\Saves` folder somewhere safe. If OneDrive manages your Documents folder, look there.
2. Download [Aurora-GZ-v1.1-win64.zip](https://github.com/Lucas-Belucci-Bellini/GenerationZero-ModMenu/releases/download/v1.1/Aurora-GZ-v1.1-win64.zip) and extract it. The separate **Source code** archives on GitHub are for developers.
3. In your Steam Library, right-click **Generation Zero** and select **Manage → Browse local files**.
4. Find `GenerationZero_F.exe`. If that folder already contains `xinput9_1_0.dll`, back up the existing DLL outside the game folder. Copy only `xinput9_1_0.dll` from the extracted ZIP into the folder beside the executable. Keep the original executable.
5. Launch the game through Steam and enter a solo session. Once your character loads, press **F5**.

For a quick first test, press **F5** again to close the menu, then press **F3** to hide the HUD and **F3** again to bring it back.

**To uninstall**, close the game, remove Aurora's `xinput9_1_0.dll` and restore the previous DLL if you had one. Removing Aurora leaves saved changes in place. Restoring an older save also rolls back any progress made since that backup.

## Controls

| Default input | Action |
|---|---|
| **F5** or click both controller sticks together | Open or close Aurora |
| **F1** | Toggle free camera |
| **F2** | Teleport to the point under your crosshair |
| **F3** | Hide or show the HUD |
| **F4** | Toggle third-person view |
| **↑ / ↓** and **Enter** | Select and open a page. You can also use the mouse |
| **Backspace** | Go back |

To change the function keys, open **Configurações** (Settings) → **Atalhos** (Shortcuts), click the current binding and press the new key. Keep the older external panel closed while running Aurora because both can respond to F5.

## Menu guide

| On-screen label | English | What you can do |
|---|---|---|
| **Jogador e inventário** | Player and inventory | Adjust health, stamina, inventory, HUD, camera, fast travel, faction, building restrictions, level, XP and skill points |
| **Teleporte** | Teleport | Travel to your aim point, enter coordinates or search preset destinations |
| **Hora e clima** | Time and weather | Pause or speed up time, sync with your clock and adjust clouds, rain, snow, lightning and wind |
| **Veículos** | Vehicles | Adjust fuel, speed and vehicle invulnerability. Spawn vehicles, devices, structures and characters |
| **Máquinas** | Machines | Search without accents, choose a count or formation, spawn preset groups, guarantee successful hacks or take remote control |
| **Itens** | Items | Send items to your backpack or storage, change equipped gear quality and adjust schematic points |
| **Configurações** | Settings | Change language, rebind keys, change font size or enable faster startup |

### God mode

Open **Jogador e inventário** and choose the options you want.

| On-screen label | Effect |
|---|---|
| Invulnerável | Take no damage |
| Resistência infinita | Sprint without running out of stamina |
| Munição infinita | Unlimited ammo |
| Itens posicionáveis e consumíveis infinitos | Unlimited deployables and consumables, including medical kits |
| Recursos ilimitados | Craft and build without spending materials |
| Peso ilimitado / Armazenamento ilimitado | Remove carry weight or storage limits |
| Multiplicador de dano por disparo | Set the in-game damage multiplier from 0.1× to 100× |
| Indetectável por máquinas | Machines ignore you |

### Things to try

- **Spawn a group.** Under **Máquinas → Grupos prontos** (Preset groups), try **Chefe com escolta** (Boss with escort), **Enxame de carrapatos** (Tick swarm), **Patrulha** (Patrol) or **Caçada** (Hunt).
- **Bring allies.** Enable **Criar máquinas aliadas** (Spawn friendly machines). Create up to 12 at a time in a circle, line or grid.
- **Take control.** Aim at a machine, open Aurora and select **Controlar máquina selecionada** (Control selected machine).
- **Take a ride.** Under **Veículos**, try infinite fuel, disable air resistance or change the speed multiplier.
- **Start a storm.** Open **Hora e clima** and adjust lightning, snow, wind and cloud cover independently.

**Cancelar** (Cancel) stops pending machine spawns and item deliveries. It does not undo completed actions.

## Items

Open **Itens** to browse more than 2,600 entries from the game's catalog.

- **Delivery.** Search or filter by category and quality, then choose your backpack or base storage. Weight limits apply unless you select **Ignorar limite de peso** (Ignore weight limit).
- **Quality.** Choose a level from 1 to 5 or, when available, select **Subir todas para 5** (Raise all to 5) for equipped weapons. Compatible attachments stay equipped. Others return to your backpack. Quality 6 is experimental and only available for some weapons.
- **Schematic points.** Add or subtract points, or select **Completar** (Complete) to cover the remaining cost in a category. Unlock the actual schematics in the game's own interface.
- **DLC.** If the game rejects an item, Aurora reports the refusal and respects the restriction.

## Save backups

Before the first change on the **Itens** page in each session, Aurora copies your saves to `%LOCALAPPDATA%\AuroraGZ\Saves`. Paste that path into File Explorer to find the backups. If the backup fails, the page stops the change. It also disables itself if a game update changes the functions it checks.

**Other pages do not create automatic backups.** Make your own copy before changing level, XP or skill points under **Jogador e inventário**.

## Test results

Version 1.1 passed a standalone Dear ImGui test for switching and reloading both languages. Live gameplay testing is pending. The table below covers version 1.0 on Steam.

| Feature | Result |
|---|---|
| Stability after the menu freeze fix | A 2-hour, 38-minute session finished without a crash or freeze |
| Backpack deliveries | The game accepted over 300 deliveries |
| Equipment quality | The game accepted six changes |
| Schematic points | The game accepted over 90 adjustments |
| Items, quality and points after saving and reopening | Confirmed by the player |
| Base storage deliveries | Confirmed by the player |
| Batch spawning, formations and groups | Confirmed by the player |
| Remaining controls inherited from the original project | Confirmed by the player |
| Multiplayer, Xbox and Microsoft Store | Outside the scope of this release |

See the [technical notes and test plan](MECANICAS-STATUS.md) in Portuguese.

## Build from source

Only developers need this step. Install Git, [Node.js](https://nodejs.org), CMake and the Visual Studio 2022 C++ build tools on Windows.

Start with a clean copy of [Generation Zero Console Thingy 1.5.1](https://github.com/j4ceee/gz-console-thingy/tree/1.5.1) in `build/console`. Run these commands once from the Aurora repository root, in order. The CMake patch disables automatic installation into your game folder.

```powershell
git -C build/console apply ../../nativo/cmake.patch
node nativo/adaptar.cjs
node nativo/traduzir.cjs
node mecanicas/estabilidade/aplicar.cjs
node mecanicas/itens/aplicar.cjs
node mecanicas/spawn/aplicar.cjs
node nativo/bilingue.cjs
cmake -S build/console -B build/native -G "Visual Studio 17 2022" -A x64
cmake --build build/native --config Release --target xinput9_1_0
```

The compiled DLL is in `build/native/out/Release/Release`. The [test instructions](MECANICAS-STATUS.md#testes) cover 39 checks you can run without launching the game.

## Maintenance and project layout

Version 1.1 is in maintenance. The current priority is fixing bugs.

| Folder | Contents |
|---|---|
| [`mecanicas/`](mecanicas) | Stability fixes, items, machine and object spawning, and tests |
| [`nativo/`](nativo) | Menu adaptations, localization and licenses |
| [`bridge/`](bridge) | Earlier Windows panel and Steam monitor |
| [`ui/`](ui) | Earlier web interface prototype |

**Project documents in Portuguese** · [Work log](STATUS.md) · [Mechanics](MECANICAS-STATUS.md) · [Native menu](AURORA.md) · [In-game tests](TESTE-PTBR.md) · [Roadmap](ROADMAP.md) · [Contributor guide](CLAUDE.md)

## Credits

Aurora builds on [Generation Zero Console Thingy](https://github.com/j4ceee/gz-console-thingy) by [jacee](https://github.com/j4ceee), which supplies the menu foundation and many of its controls. That project builds on [jc4-console-thingy](https://github.com/aaronkirkham/jc4-console-thingy) by Aaron Kirkham and credits tables by aSwedishMagyar, sanitka and pigeon.

The original project's [MIT license](nativo/LICENSE-Console-Thingy.txt) and the [licenses for Dear ImGui, MinHook, meow-hook and fonts](nativo/licenses) are included in this repository.

Aurora GZ is an independent fan project. It is not affiliated with the developers or publisher of Generation Zero. The game and trademarks belong to their respective owners.
