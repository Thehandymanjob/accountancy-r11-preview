# فهرست موضوعی دفترچه تعمیرات

مرجع کامل: [REPAIR_HISTORY_FA.md](./REPAIR_HISTORY_FA.md)

## جست‌وجوی سریع بر اساس علامت

| اگر این مشکل را دیدی | ابتدا این مورد را باز کن | بررسی اولیه |
|---|---|---|
| User Guide و علامت‌های راهنمای کنار دکمه‌ها و زبان پیش‌فرض | [HELP-GUIDE-001](./REPAIR_HISTORY_FA.md#help-guide-001--خطای-نحوی-در-تعریف-زبانها-و-فصلهای-راهنما) | R90: دکمه تکراری حذف شد؛ PR #133 باز؛ Gate/Deploy در انتظار؛ Safari و Production بدون تغییر. |
| متن فارسی/عربی در User Guide با واژه انگلیسی یا عدد به‌هم می‌ریزد و شماره فهرست‌ها از متن فاصله دارد | [UI-BIDI-001](./REPAIR_HISTORY_FA.md#ui-bidi-001--اصلاح-نمایش-متن-ترکیبی-در-راهنمای-راستبهچپ) | R65: اصلاح ساختار RTL؛ R91: توضیحات انگلیسی پایین صفحه در حالت فارسی LTR و وضعیت ترکیبی فارسی/انگلیسی RTL ایزوله؛ Preview در انتظار Gate/Deploy/Safari |
| انتخاب Category هزینه بعد از لمس گزینه روی «Select a category» می‌ماند یا مقدار انتخابی نمایش داده نمی‌شود | [ACC-CAT-002](./REPAIR_HISTORY_FA.md#acc-cat-002--انتخاب-دستهبندی-هزینه-در-دکمه-ثبت-نمیماند) | در `syncCategoryPicker()`، گروه را از خروجی `getExpenseCategoryGroups()` پیدا کن؛ تعریف ثابت گروه‌ها `items` ندارد و فقط `base` دارد |
| گزینه‌های Category هزینه‌ها در یک فهرست مخلوط هستند یا مورد جدید در همه گروه‌ها قاطی می‌شود | [ACC-CAT-001](./REPAIR_HISTORY_FA.md#acc-cat-001--تفکیک-و-نگهداری-مستقل-دستهبندی-هزینهها) | فهرست‌های مستقل Materials، Car Expenses، Tools و Others؛ Add New One در هر گروه؛ ذخیره در expenseCategoryLists داخل Accounting IndexedDB state |
| ورود به Monitor & Diagnostics از پایین صفحه شروع می‌شود | [UI-MONITOR-SCROLL-001](./REPAIR_HISTORY_FA.md#ui-monitor-scroll-001--باز-شدن-monitor--diagnostics-از-ابتدای-صفحه) | پس از فعال‌شدن پنل و renderMonitor، در فریم بعدی scroll سند فقط برای Monitor به بالا بازنشانی شود |
| دکمه Back در صفحه Settings به Accountancy برمی‌گردد، نه منوی اصلی | [UI-SETTINGS-BACK-001](./REPAIR_HISTORY_FA.md#ui-settings-back-001--بازگشت-مستقیم-از-صفحه-settings-به-منوی-اصلی) | نگاشت `ACCOUNTING_PARENT.settings` و تابع `goBackOnePage()`؛ والد باید `launcher` باشد و والد هر هشت زیرصفحه Settings از جمله `languageSettings` برابر `settings` باشد |
| زمان Last Updated خالی است، قدیمی می‌ماند یا با Deploy جدید همگام نیست | [DEP-TIME-001](./REPAIR_HISTORY_FA.md#dep-time-001--زمان-last-updated-به-دلیل-وابستگی-به-github-api-نمایش-داده-نمیشد) | سرویس مشترک؛ GET عمومی GitHub Actions؛ فقط اجرای موفق workflow دقیق Pages روی main؛ نمایش updated_at در Europe/London؛ در خطا «در دسترس نیست» و بدون تاریخ کهنه |
| بکاپ کامل Production در Preview پذیرفته نمی‌شود | [DATA-001](./REPAIR_HISTORY_FA.md#data-001--بازیابی-بکاپ-کامل-production-در-پایگاه-داده-جداگانه-preview) | منبع Production، مقصد مستقل Preview، SHA pin و restore handshake؛ کنترل مقصد را حذف نکن |
| PDF فاکتور روی A4 از چپ و راست تراز نیست | [PDF-INV-001](./REPAIR_HISTORY_FA.md#pdf-inv-001--تراز-افقی-سند-pdf-فاکتور-روی-a4) | عرض سند، عرض قابل چاپ و حاشیه‌های متقارن در مسیر مستقل فاکتور؛ گزارش مالی را تغییر نده |
| PDF preview می‌گوید iframe در دسترس نیست | [PDF-PREVIEW-001](./REPAIR_HISTORY_FA.md#pdf-preview-001--ساختار-closing-script-در-html-پیشنمایش-pdf) | HTML popup و closing script tag |
| تولید PDF در iPhone Safari متوقف یا ناپایدار است | [PERF-PDF-001](./REPAIR_HISTORY_FA.md#perf-pdf-001--فشار-حافظه-در-مسیر-تولید-pdf-در-iphone-safari) | canvas scale، capture height و حجم DOM |
| PDF گزارش مالی روی A4 از چپ و راست در مرکز نیست، برش می‌خورد یا صفحه‌بندی/چاپ مشکل دارد | [PDF-LAYOUT-001](./REPAIR_HISTORY_FA.md#pdf-layout-001--اصلاح-چیدمان-چاپ-گزارش-مالی-برای-a4-و-موبایل) | R8: Share Sheet و block-flow؛ R9: margins 12.5mm؛ R10: حاشیه PDF صفر و مرکزکردن captureRoot با عرض 185mm |
| عنوان بخش‌ها یا جدول‌ها در PDF گزارش کامل پروژه از محتوای مربوط جدا می‌شود | [PRJ-PDF-001](./REPAIR_HISTORY_FA.md#prj-pdf-001--صفحه‌بندی-گزارش-کامل-پروژه-و-جلوگیری-از-جداافتادن-عنوان-بخشها) | صفحه‌بندی مستقل html2pdf در Project Workspace؛ h3/h4، خلاصه بخش، thead و ردیف‌های جدول |

| دکمه Factory Reset پیش از تأیید واقعی همه پیش‌نیازها فعال می‌شود یا فایل Snapshot/Import اعتبارسنجی نمی‌شود | [SEC-RESET-001](./REPAIR_HISTORY_FA.md#sec-reset-001--گردشکار-factory-reset-ناقص-است-و-دکمه-نهایی-زودهنگام-فعال-میشود) | R1/R2 در Preview development؛ native HTML و reset runtime fail-closed؛ هش Snapshot مطابق قرارداد Recovery اصلاح شد؛ R45 Version Authority Gate PASS. Pages deploy و Safari pending هستند. |
| افزودن Vehicle History برای خودرو، سرویس، مایلج، بیمه/مدارک، یادآوری، گالری و Backup/Restore مستقل | [VEH-001](./REPAIR_HISTORY_FA.md#veh-001--vehicle-history-workspace-r94) | R94 منتشر شد؛ R95 پشتیبان‌گیری JSON مستقل با Blobها و Restore تراکنشی شش Object Store اضافه می‌کند؛ ۱۱ زبان؛ R95 Gate/Deploy/Safari pending؛ Production بدون تغییر |

## قاعده نگهداری بدون تکرار

- هر شناسه فقط یک‌بار در این فهرست می‌آید.
- اصلاح موقت و اصلاح کامل‌ترِ یک مشکل، نسخه‌های متوالی راه‌حل در همان پرونده هستند؛ ردیف یا شناسه جدید نساز.
- با تکمیل یا بازگشت مشکل، وضعیت همان ردیف را به‌روز کن.
- فقط علت ریشه‌ای مستقل و مستند، شناسه جدید می‌گیرد.

## دسته‌ها

- **AUTH:** Authority، SHA، branch، version و release gate
- **DEP:** GitHub Pages، deployment، URL و timestamp
- **UI:** دکمه‌ها، navigation و فرم‌ها
- **PDF:** preview، چاپ، صفحه‌بندی و Share
- **ACC:** درآمد، هزینه و reconciliation
- **ID:** شماره فاکتور/درآمد/هزینه و sequence
- **DB:** IndexedDB، schema، persistence و recovery
- **PRJ:** پروژه، زیرپروژه و P&L
- **SEC:** امنیت و دسترسی
- **PERF:** حافظه، سرعت و پایداری
- **DATA:** بکاپ، import/export و صحت داده
- **HELP:** User Guide، انتخاب زبان و ساختار محتوای چندزبانه

## قانون
پیش از هر عیب‌یابی یا اصلاح، این فهرست و دفترچه کامل را بررسی کن. تطابق باید بر اساس علت ریشه‌ای و شواهد باشد، نه صرفاً شباهت ظاهری. دستور کامل و اجباری در `VERSION-AUTHORITY.json` است.


## R79 — User Guide render diagnostics
- All-language blank guide issue remains under investigation.
- R79 validates 12 chapter entries, builds them in a detached fragment, exposes render diagnostics, displays visible errors, and retries on User Guide open.
- PR #109 is pending Version Authority Gate. Not merged or deployed. Production unchanged.


## وضعیت جاری HELP — User Guide (R79)
- R79 در Preview منتشر شد؛ PR #109 Merge، Version Authority Gate PASS و GitHub Pages Deploy PASS.
- تشخیص خطای نمایش و پیام خطای قابل مشاهده اضافه شده است.
- وضعیت: **Fixed — awaiting verification**؛ تأیید نهایی نمایش فصل‌ها در iPhone Safari هنوز دریافت نشده است.
- Production دست‌نخورده است.


## R80 — User Guide render bridge
- R79 still showed a blank chapter container in the user's iPhone Safari screenshot; its diagnostic message was also absent.
- R80 adds a separate end-of-document bridge to invoke the exported renderer after DOM readiness, load, pageshow, and User Guide activation. A visible diagnostic is shown if the renderer is missing or fails.
- PR and Preview deployment pending. Production unchanged; Safari verification pending.


## R80 — Preview deployment
- PR #111 merged; Version Authority Gate PASS; GitHub Pages deployment PASS.
- Independent User Guide render bridge deployed to Preview. Actual iPhone Safari verification remains pending.
- Production and accounting data remain unchanged.


## R81 — HTML script boundary repair
- R80 screenshot showed raw JavaScript source rendered in the page.
- Root cause: the R80 bridge was inserted at the first literal `</body></html>` occurrence, which was inside a JavaScript string used to generate the PDF/print preview document, not at the real end of the app. Its `</script>` prematurely closed the parent script, exposing the remaining JavaScript as page text.
- R81 removes the misplaced bridge and appends it immediately before the final document closing tags. Preview PR/Gate/deployment and Safari verification are pending. Production and financial/IndexedDB data unchanged.


## R81 — Preview deployment
- PR #113 merged; Version Authority Gate PASS; GitHub Pages deployment PASS.
- R80 script-boundary regression corrected in R81. User iPhone Safari verification pending.
- Production and accounting data remain unchanged.


## R84 — Preview deployment verified
- PR #118 merged to Preview main; R84 Build ID `THA-273-R11-PREVIEW-20261128-R84`, Help Runtime R68.
- Version Authority Gate PASS on final PR head and Preview main; GitHub Pages Build, Deploy and Report Build Status PASS.
- Contextual-help toggle is deployed for 131 completed help entries; 97 registry entries remain CONTENT_DRAFT and are not claimed as complete. THA-HLP-0072 remains deliberately inactive in Preview.
- Status: **Deployed to Preview — awaiting iPhone Safari verification**. Production and financial/IndexedDB data unchanged.


## R85 — Settings contextual help coverage
- Added seven exact scoped help attachments: six Settings shortcut cards and the User Guide language selector.
- Runtime R69; 139 publishable guide entries; 120 static bindings; 138 total attached Help IDs. THA-HLP-0072 remains deliberately inactive; 90 other registry entries remain drafts.
- Static source audit PASS. Preview Gate, Pages deployment and iPhone Safari verification pending. Production and financial/IndexedDB data unchanged.


## R85 — Preview deployment verified
- PR #121 merged to Preview main; Version Authority Gate PASS on PR head and merge commit; GitHub Pages build/deploy PASS.
- Six Settings cards and the User Guide language selector are connected to seven completed 11-language help entries. Runtime R69.
- iPhone Safari verification remains pending. Production and financial/IndexedDB data unchanged.


## R92 — اصلاح چیدمان دوجهته User Guide فارسی
- عنوان فصل‌ها به شماره، عنوان و نشانگر مستقل تقسیم شد تا ترتیب RTL/LTR و فلش باز/بسته ثابت بماند.
- متن لاتین داخل پاراگراف‌ها و مراحل فارسی با عنصر bdi و جهت LTR ایزوله می‌شود؛ کدها نیز LTR هستند.
- متن و ترجمه فصل‌ها و منطق برنامه تغییر نمی‌کنند. تغییر Preview-only است؛ Gate، Pages و آزمایش iPhone Safari باید PASS شوند.

- **R92:** PR #137 ادغام شد؛ Gate پس از ادغام و GitHub Pages Deploy هر دو PASS. انتشار Preview انجام شد؛ آزمایش iPhone Safari هنوز نیازمند تأیید کاربر است.


## R93 — Settings / User Guide
- علت اختلاف Production R13: دو کارت Language و Help قدیمی باقی مانده بودند و چک‌باکس contextual Help و runtime آن منتقل نشده بودند.
- Preview R93: شش کارت Settings، یک User Guide واحد، انتخاب زبان، چک‌باکس Help و Contact Us؛ مسیر فصل ۱۱ در ۱۱ زبان `Settings → User Guide` است.
- Runtime Help فقط با انتخاب کاربر فعال می‌شود و در شروع برنامه خاموش است تا اسکن سراسری باعث هنگ نشود.
- Production تا تأیید R93 در iPhone Safari دست‌نخورده می‌ماند. کیفیت Punjabi (PA) هنوز نیازمند بازنویسی گورموخی است.

- **R93 وضعیت:** Preview منتشر شد؛ PR #139 Merge، Gate PASS و Pages Deploy PASS. تأیید عملکرد چک‌باکس و چیدمان Settings در iPhone Safari باقی مانده است. Production دست‌نخورده است.
