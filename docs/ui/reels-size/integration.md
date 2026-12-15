# Integration Notes — Wave 2: Full-Screen Reels (`gemini/reels-size`)

## Legacy CSS Rules in `src/index.css` Safe to Delete
`src/components/VerticalReelsView.css` overrides all layout rules via cascade order (imported after `src/index.css`). Claude can remove the following legacy Reels rules from `src/index.css` once merged (moving any still-referenced cosmetic sub-rules like `.tm-reels-comments-drawer`, `.tm-reels-heart-burst`, `.tm-reels-remix-cta-pill` into `VerticalReelsView.css` if desired):

- `src/index.css:2642–2766`: `.tm-reels-viewport`, `.tm-reels-top-nav`, `.tm-reels-pill-btn`, `.tm-reels-counter`, `.tm-reels-container`, `.tm-reels-slide`, `.tm-reels-media-wrap` (especially the old `padding: 8px 8px 254px` / `10px 68px 172px 10px` and `container-type: size` sizing), and `.tm-reels-img`
- `src/index.css:2798–2807`: `.tm-reels-meta-overlay`
- `src/index.css:2840–2901`: `.tm-reels-action-bar`, `.tm-reels-action-btn`
- `src/index.css:4627`: `.tm-reels-top-nav .tm-reels-pill-btn.tm-reels-radio` (if migrated into `VerticalReelsView.css`)
- `src/index.css:4859–4911`: `.tm-reels-quick-loop-row`, `.tm-reels-remix-cta-pill`, `.tm-reels-share-cta-pill`, `.tm-reels-report-pill`
