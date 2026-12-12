# Accommodation discovery sections — 2026-12-02

Approved scope: extend the existing navy/petrol accommodation page with Eli selection, destination discovery, stay styles, a stay narrative, nearby inspiration, a map, guide/FAQ and host cooperation.

Design: retain #041722 midnight base, #0b2635 elevated surfaces, #d6ae69 gold and #fff2d8 cream; Vazirmatn; RTL. Destination cards use arch-shaped photographs; narrative uses a large approved conceptual courtyard image. Other surfaces remain restrained and text-led. Native details elements provide accessible FAQ disclosures.

Data: discovery reads the latest 12 published accommodations independently of current catalogue filters; map markers require both published coordinates. Related links are deduplicated from those records. No unpublished data, artificial endorsements, invented travel distances or invented stays. Eli selection and narrative explicitly await documented publication. Existing host cooperation CTA retained.

Verification: 9 tests passed in three files; TypeScript noEmit passed; whitespace diff check passed; official local /fa/stays returned HTTP 200. Existing 3000 service reused.

final result: blocked

Visual browser verification of newly added sections is blocked: CUA initialization timed out twice. Desktop/mobile CSS has been implemented but not newly confirmed visually. This replaces no previous verification of the existing hero. Populated card/map examples also require published data.
