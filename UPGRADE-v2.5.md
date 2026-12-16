# V2.5 Wedding Slideshow
1. Apply supabase/upgrade-v2.5.sql in Supabase SQL Editor.
2. Copy patch into project root after V2.4. Only existing file replaced is app/admin/page.tsx (adds navigation link). If locally modified, add `<a href="/admin/slideshow">Trình chiếu ảnh cưới</a>` to admin-nav manually instead.
3. npm run typecheck; npm run build; npm run dev.
4. Open /admin/slideshow, configure and save. Open /slideshow. F toggles fullscreen; Space pauses; arrows navigate. Escape exits fullscreen. Music requires click. Reload slideshow after changing settings.
5. Test on venue computer before event. Browser image preloading is best effort, not offline storage. Keep local backup of photos. Both admins share configuration; date uses groom reception date. Album order is reused; selected images retain album order. Public slideshow is accessible to anyone with URL.
