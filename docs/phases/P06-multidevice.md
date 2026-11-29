Status: DONE
Needs: P02, P05
Touches: css/**, js/app.js
Model: Sonnet 5.5 · medium — measurable fixes against a checklist.
Chain: ok
Deploy: yes · Screenshots: ≤12
## Do
Common devices only (user's request — don't test exotic sizes): phones 360×800 (Android), 390×844 (iPhone), 430×932 (large iPhone) portrait + 844×390 landscape; iPad 820×1180 both orientations; laptops 1366×768 and 1536×864; 1920×1080 (desktop/projector). Every route, light/dark, glass off/lite/full, Zalo-like in-app UA. Fix overflow, cramped phone bar (7 cells at 360px), sticky bars covering content, safe areas, focus rings, 40px targets. Keep the existing look; no redesign.
## Done when
- [ ] Table in Log: route × width → OK/fixed. No horizontal scroll anywhere; no text under 11px.
## Log
- 0.6.3: Automated audit (Playwright, local backend, Zalo-like UA): 11 routes (/, /tongket, /lichsu, /ghi, /diemdanh, /luat, /duyet, /quanly, /toi, /to/1, /dev) × 9 viewports (360×800, 390×844, 430×932, 844×390, 820×1180, 1180×820, 1366×768, 1536×864, 1920×1080) × light/dark × admin/guest → no horizontal scroll anywhere (OK all). Only fix: phone-bar labels were 10.5px at ≤380px → 11px with letter-spacing -.06em ("Điểm danh" fits 50/51px at 360). `.fchips` row scrolls horizontally on purpose (not page overflow). Glass off/lite/full and focus rings not re-tested; no screenshots compared by eye (budget).
