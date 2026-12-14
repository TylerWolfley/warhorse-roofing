# Warhorse Roofing

The source for [warhorse-roofing.com](https://warhorse-roofing.com/) is in `dist/` on `main`. GitHub Pages serves the contents of that directory from the root of `gh-pages`. Keep the existing `CNAME` and `.nojekyll` files there.

## Editing

- The four active pages are Home, Services, About Us and Contact. Old links under `projects/` and `service-area/` redirect to the appropriate page or section.
- Update the phone number and email once in `contact.json`. Run `node tools/sync.mjs` after any contact, JavaScript or CSS change. The script updates static links, visible numbers and stylesheet and script cache keys. No runtime configuration request is needed.
- Keep the shared header and footer consistent on the four pages. Check that the main page stays white inside a dark viewer, especially below the homepage hero. Keep the company’s Fremont County location on About Us and the service area on Home and Contact. Shared styles live in `styles.css`. Page styles are `assets/home.css`, `assets/services-guide.css`, `assets/about-crew.css` and `contact.css`.
- Use responsive previews for large photos. Keep the original image as the full-size gallery link. Check for client and supplier names before adding new photos. The homepage closing photo is from Jackson, Wyoming. The school roof in Rexburg, Idaho appears on About Us.
- The quote form posts to the Warhorse Formspree endpoint in `dist/contact/index.html`. Update the destination check in `tools/check.mjs` when changing endpoints. Formspree controls notification recipients. With JavaScript the page confirms an accepted request or keeps the answers available for retry, email or copy. Without JavaScript the browser posts directly to Formspree. Phone and email remain available.
- Customers can provide a phone number, an email address or both. The roof type defaults to “Not sure”. After a successful request, the photo button opens a draft addressed to Warhorse with the customer's name and nearest town. Customers attach and send photos in their email app. Use simulated responses to test without sending leads to the client.
- The original fonts and unused gallery files are in `archive/` outside the deployed site. The original logo and gallery originals remain in `dist/assets/`.

## Checks and publishing

Use Node 20+ for `node tools/check.mjs`. Preview with `python -m http.server 8000 --bind 127.0.0.1 --directory dist`. Test keyboard navigation, Escape, full-size images, input validation and small screens. Publish only the reviewed contents of `dist/` to the Pages branch. Check the deployment result and verify the homepage, Services comparison and Contact page on the custom domain.
