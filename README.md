# Snake Pit

Up to 16 snakes in one pit. Eat to grow, and don't hit anyone. For 1 to 16 players, in any browser.

![Snake Pit](assets/cover.jpg)

This is a demo for [Agent Game Server](https://agentgameserver.com), which runs the rooms, connections and saves. It shows a game that moves by itself, with `tickRate: 10`. The server moves every snake, and the screen slides them between updates so they look smooth. A new snake waits for its first turn and starts slowly.

## Make it your own

Tell your coding agent:

> Clone https://github.com/AgentGameServer/snake-pit into a new folder and ask me what I want to change. Then read https://agentgameserver.com/publish.md and publish it as a new project of mine.

## What is here

| File | Job |
| --- | --- |
| `server.js` | The rules, which run on the server |
| `index.html`, `assets/game.js`, `assets/style.css` | The screen |
| `assets/room.js`, `assets/room.css` | Inviting people, the player list and messages, the same in all our demos |
| `assets/cover.jpg` | The picture on the page people see before they play |
| `moves.json` | Sample moves for the check before publishing |
| `test.js` | Tests of the rules. Run `node test.js` |

There is nothing to install or build. The [guide](https://agentgameserver.com/guide.md) explains how the files work together.

## License

[MIT](LICENSE)
