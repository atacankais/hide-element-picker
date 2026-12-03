# Hide Element Picker

Chrome extension to hide any element on a web page with one click. Hidden elements are saved per website.

## Install

1. Go to the [Releases](../../releases) page and download **Source code (zip)** from the latest release.
2. Unzip it.
3. Open `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).

## Usage

1. Click the extension icon and choose **Pick elements to hide**.
2. Hover over the page. The element under your cursor is highlighted.
3. Click to hide it. Use ↑ / ↓ to select the parent or child element, and press Esc when you're done.

Open the extension popup to see everything hidden on the current site, show elements again one by one, or restore all.

## Privacy

Hidden elements are stored locally in your browser (`chrome.storage.local`). The extension does not collect or send any data.

## Limitations

- Doesn't work on Chrome's internal pages or the Chrome Web Store.
- Elements inside iframes can't be picked.
- If a website changes its layout, a saved rule may stop matching and the element needs to be picked again.
