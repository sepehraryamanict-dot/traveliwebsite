# Approved pool card verification — 2026-12-03

Implemented after the approved spa card in the accommodation discovery flow (#stays-pool).

Asset: final user-approved exec-aebb0bcc-5021-4a88-968c-ae3e577d4670.png encoded without cropping to public/images/stays/eli-pool-approved.webp. Original 3:1 composition preserved. Gold raised lettering reuses the spa typography; the title reads «چند ساعت کنار آب» on the dark right-hand area. On mobile the title remains visible, while secondary copy is hidden to prevent crowding.

Checks:
- Browser desktop: correct approved photo, navy text area, title, subtitle and surrounding layout inspected.
- Browser mobile 390x844: full image retained, title legible, link and guide below the card accessible.
- Native guide expanded successfully; clicked pool link and observed /fa/stays?amenity=POOL#stays-catalog and filtered empty state. The official database has no published matching records.
- Nine existing accommodation tests passed in three files.
- No changes to database, reservation workflows or public deployment.

final result: passed
