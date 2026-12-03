<p align="center"><strong>English</strong> · <a href="README.zh-CN.md" lang="zh-CN">简体中文</a> · <a href="README.ja.md" lang="ja">日本語</a></p>

<p align="center">
  <a href="https://dlook.site">
    <img src="docs/assets/dlook-banner-en.png" alt="DLook — Find your next favorite — and a better price." width="100%" />
  </a>
</p>

<h1 align="center">DLook</h1>

<p align="center"><strong>Find your next favorite — and a better price.</strong></p>
<p align="center">Discover DLsite works, browse discounts, and explore recorded price history</p>

<p align="center">
  <a href="https://dlook.site"><img src="https://img.shields.io/badge/Visit-dlook.site-2563eb?style=flat-square" alt="Visit dlook.site" /></a>
  <img src="https://img.shields.io/badge/Interface_languages-5-eab308?style=flat-square" alt="5 interface languages" />
  <img src="https://img.shields.io/badge/Display_currencies-9-2563eb?style=flat-square" alt="9 display currencies" />
  <img src="https://img.shields.io/badge/Devices-Mobile_%26_desktop-475569?style=flat-square" alt="Mobile and desktop layouts" />
</p>

<p align="center">
  <a href="https://dlook.site"><strong>Try DLook</strong></a> ·
  <a href="https://dlook.site/?screen=sale">On sale</a> ·
  <a href="https://dlook.site/?screen=lowest">Historical lows</a> ·
  <a href="https://github.com/CbShuiMu/DLook/issues">Issues &amp; suggestions</a>
</p>

---

## Find works and check deals with ease

Remember a title, or just the name of a creator, circle, or brand? Enter a keyword in DLook to search the catalog, then narrow your results by type, language, price, and release date.

Discover something you like, check its discount and recorded price history, and find an official translation — with the information you need before buying in one place.

## What you can do with DLook

| Feature | How it helps |
| --- | --- |
| **Quick search** | Search by title, creator, circle, brand, or product ID. Name suggestions help you find the right match as you type. |
| **Discover discounts** | Browse works currently on sale and sort by discount or price to find options within your budget. |
| **Historical lows and price history** | Explore recorded promotional prices and spot works at their recorded low to help decide when to buy. |
| **Filter to your taste** | Filter by product type, work language, official translation, yen price range, and more, with pagination and sorting. |
| **Creator and circle pages** | Follow creator, circle, or brand labels to discover more works from the same source. |
| **Related language editions** | Find related editions in work details, based on official language selectors, and distinguish originals from translations. |
| **Multiple languages and currencies** | Browse in a familiar interface language and view reference conversions from yen to your preferred currency. |
| **Browse anywhere** | Use mobile or desktop layouts with automatic system dark mode. Share searches, filters, and work links. |

## Get started in three steps

1. **Open [dlook.site](https://dlook.site)** and enter a title, creator, circle, brand, or product ID.
2. **Refine your results** by language, type, and budget, or go straight to [works on sale](https://dlook.site/?screen=sale) or [historical lows](https://dlook.site/?screen=lowest).
3. **Open a work's details** to check price history, related editions, and official sources, then confirm product information on DLsite.

No client app is required. Just open your browser.

## Browser extensions for DLsite

The extensions display recorded lows, discounts, and links to price history on DLsite product pages, in the cart, and in wishlists. Filter works on the current wishlist page by “New low,” “At record low,” or “Recorded low,” and check eligible bundle offers in the cart. Language and currency follow DLsite's settings; you can also choose an interface language from the extension menu.

Download the files for your platform from [GitHub Releases](https://github.com/CbShuiMu/DLook/releases).

- **Chrome, Edge, and QQ Browser**: Extract the corresponding ZIP. Use the Chrome package for QQ Browser. Enable developer mode on the extensions management page and load the folder containing `manifest.json`.
- **Firefox on desktop and Android**: Releases include a Firefox extension ZIP and source code for review. Use a Firefox-signed extension for everyday installation.
- **Safari on iPhone, iPad, and Mac**: Enable [Userscripts](https://apps.apple.com/app/userscripts/id1463298887), save the `.user.js` file to the app's scripts folder, and allow it to run on DLsite.

After you sign in to DLsite Play, DLook provides bottom navigation for Library, My lists, Playlists, Offline, and Settings. Purchased audio that supports online playback can be saved temporarily, one track at a time, while connected. Play saved tracks from “Offline” in the same browser when disconnected. Safari's Userscripts also needs permission to run on `play.dlsite.com`.

[Extension source](play-ui-next) · [Historical low API (Chinese)](docs/price-lows-api.md)

### Three price card states

The extension uses three card styles to show how the current price compares with DLook's recorded low.

<p align="center">
  <img src="docs/assets/dlook-price-cards-en.png" alt="Three DLsite extension cards: New low for a current price below the previous recorded minimum, At record low for a matching price, and Recorded low for the stored minimum when the current price is not confirmed at that level." width="100%" />
</p>

Prices in the illustration are examples. Historical lows cover only the price records collected by DLook.

## Historical low API

Use `GET /api/price-lows` to look up DLook's recorded lowest prices and corresponding discounts by DLsite product ID. See the [DLook historical low API documentation (Chinese)](docs/price-lows-api.md) for request examples, response fields, and error codes.

## Browse in familiar languages and currencies

**Interface languages:** 中文 · English · 日本語 · 한국어 · ไทย

**Display currencies:** CNY · JPY · USD · KRW · THB · AUD · CAD · GBP · EUR

Choose interface and work languages separately. Work titles and creator names retain their original text. Converted prices show the exchange-rate date; sorting, price ranges, and low-price comparisons use the original yen amounts.

## About the data and prices

- Work information and related editions are compiled from public DLsite sources, and the catalog is updated continuously. Available content and navigation may vary by region.
- “Historical low” means the lowest price **among prices recorded by DLook that have already taken effect**. It does not represent DLsite's complete price history or any future lowest price.
- Prices and discounts may change between updates. Currency conversions are for reference. Check official DLsite pages for product information, offer conditions, and checkout totals.
- DLook is an independent work information and price lookup service and is not affiliated with DLsite. Work titles, cover images, trademarks, and other rights belong to their respective owners.

[Privacy policy](https://dlook.site/privacy) · [Terms of service](https://dlook.site/terms) · [Sitemap](https://dlook.site/sitemap)

## Feedback and support

Found a page issue, missing information, or a feature you would like to see? Share it in [Issues](https://github.com/CbShuiMu/DLook/issues). For a specific work, include its product ID, page link, and steps to reproduce the issue. Please leave out private account or payment information.

If DLook helped you find a favorite, consider giving this repository a **Star** or sharing [dlook.site](https://dlook.site) with someone who might find it useful.

This repository provides an introduction to DLook, browser extensions, public API documentation, and a place to report issues.

## License

DLook is licensed under [GPL-3.0-only](LICENSE). Third-party components, icons, and materials remain subject to their respective licenses and terms of use.
