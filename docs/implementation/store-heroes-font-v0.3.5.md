# Store heroes and Persian headings — v0.3.5

2026-10-17. User approved the proposed layout and requested transparent logo background as an addition.

Affected: globals.css heading typography, storefronts.css responsive hero layout, CatalogHero and SouvenirCatalog, three regression tests. Reused conceptual store images already in public/images/home, not actual product inventory photography.

All semantic h1–h6 and role=heading elements now use self-hosted Vazirmatn. Latin storefront wordmarks remain unchanged. Storefront palettes remain isolated.

Store landing heroes show related temporary imagery in a split desktop layout, image above text on mobile. Primary collection and secondary guide anchors stay inside the hero, with existing category navigation accessible beside actions. Redundant explanatory asides are hidden, while their guides remain below.

Verification: three tests observed failing before implementation; 272 full-suite tests pass after implementation. TypeScript test-fixture mismatch was corrected (explicit invalid:false query). TypeScript and ESLint pass. Chrome checked all three hero pages, Vazirmatn computed style on Jeweli/souvenirs and no horizontal overflow on 390px equipment view; souvenir primary action reached #souvenir-catalog. Equipment click automation timed out and is not claimed as a successful manual interaction. Logo transparency processing is tracked separately, not assumed complete.

Production build also passed. Screenshot: ../../outputs/jeweli-image-hero-proof.jpg. An initial Next Image development warning reported a static parent during hot reload; inspected final computed parent positioning was relative/absolute as required.

Follow-up browser action through the native accessibility link succeeded for equipment, reaching /fa/travel-shop#store-catalog; this resolves the earlier automation timeout limitation for its primary action.

Logo background extraction uses built-in image editing, not CLI/API keys. Prompt: remove off-white background only to true alpha transparency; preserve exact dark stylized letters, gold diamonds and ART OF TRAVEL AND ADVENTURE tagline; no redesign. First call failed with connection error. Retry pending during this verification. The logo wrapper background itself is now transparent, but the original JPG is intentionally retained until a validated transparent asset is available.

End-of-turn limitation: retry did not return an output after prolonged waiting and orchestration was stopped. No transparent image was received or integrated. Logo background removal remains incomplete; request approval for deterministic local image processing or a supplied transparent PNG rather than silently replacing the mark.
