# Launch list

## Files
| File | Use it for |
|---|---|
| `gatespin-demo-web` zip | The free demo that plays on the store page (first 2 campaigns) |
| `gatespin-offline` zip | Paid download. One file that opens in any browser |
| `gatespin-windows-x64`, `gatespin-mac-arm64`, `gatespin-mac-x64`, `gatespin-linux-x64` zips | Paid downloads as normal apps |
| `gatespin-full-web` zip | The full game for your own website. Do not put it on a public page if you want to charge for it |
| `store/art`, `store/screenshots`, `store/trailer.mp4` | Covers, pictures and the trailer |

Make them again at any time: `node tools/build.js`, then `cd desktop && npm install && npm run build`.

## itch.io: the quickest way to sell
1. Make an account, choose "I am interested in selling", and set up payouts and tax details.
2. Create two projects. "Gatespin Demo": kind HTML, free, upload the demo zip, tick "This file will be played in the browser", size 1180 x 760, turn on the full screen button and "Mobile friendly".
3. "Gatespin": kind Downloadable, price $6.99, upload the offline zip and the four app zips and tick the right system for each.
4. Paste the text from `STORE-PAGE.md`. Add the cover, the screenshots and the trailer (itch.io takes trailers as a YouTube link).
5. Answer the AI question with yes. Projects that do not can disappear from search.
6. Link each page to the other. Set both to public.

## Steam: start now, sell in some weeks
1. Join Steamworks and pay the $100 fee for the game.
2. Upload the pictures in `store/art`, the screenshots, the trailer file and the text. Compare the sizes with Valve's current templates first.
3. Fill in the content survey, including the AI question.
4. Put the "Coming Soon" page up early. Wishlists before launch matter more than anything else on Steam.
5. Upload the Windows, Mac and Linux folders with SteamPipe and send the build for review.

## Before you charge money
- **Random summons.** Heroes come from random summons that cost only scrolls earned by playing. Nothing random can be bought. Say so in the content survey and age rating forms, because some ask about random items. If you ever sell scrolls for money, the loot box rules of each country apply, so do not add that without advice.
- **Name.** Search for "Gatespin" in the trademark registers of the countries you care about. A web search found no game with this name, which is not a legal check.
- **Warnings on download.** The Windows and Mac apps are not signed. Windows shows a blue "unknown publisher" box, and Mac refuses the first double click. Signing needs a paid Apple developer account and a Windows certificate in your name. Steam downloads avoid most of this.
- **Try each app** on a real Windows computer and a real Mac.
- **Play it yourself** from start to finish at least once, with sound on.

## Price
$6.99, with 10 to 15% off in the first week. The closest game, Slotbound, sells at $8.99 and has about 2,000 reviews; a new name should sit just under it.
