# หน้าเวที: design

A gig-poster look (since 2026-12-23): flat red, sky blue and yellow on white, near-black red at night. It no longer uses
the shared App shell. Kanit for titles and Anuphan for text, via next/font. All styles and colour tokens are in
`app/globals.css`; the drawings are in `components/art.tsx`, so no real artist's picture is used.

- Listing: the stage drawing is the one big picture, then the search and the shows, soonest first.
- Seats are 44px buttons with `aria-pressed`. The map scrolls sideways inside its own box on narrow
  screens, and the row letters stay in view.
- Taken seats show a cross on an outlined tile and are named "ไม่ว่าง" for screen readers, so the state never rests on
  colour alone.
- The order bar sticks to the bottom of the show page; `scroll-padding` keeps a focused seat clear of it, so its
  seat list is cut at two lines (the checkout shows all of them).
- Floor: text 14px or larger, controls 44px or larger, visible focus, light and dark from the system setting.

The footer of every view says that the data is made up, nothing is charged and tickets stay in this browser.
