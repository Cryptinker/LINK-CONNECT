# Manufacturing: LINK
1. Sign in with admin or manufacturing role and choose Manufacture.
2. Select LINK Key, Tag, Card or Universal and a quantity (1–50). Use a descriptive batch name.
3. Generate the batch. Securely export CSV or print activation cards before closing; codes are available only once. Treat both as sensitive ownership credentials. Cards show activation code separately from QR/public URL.
4. Go to NFC workstation, select batch/device, copy permanent public URL. Use NFC Setup instructions to write the physical tag.
5. Verify the link using an NFC phone and QR; before activation the page should say not activated.
6. Explicitly record programming, QC pass/fail with notes, package and mark ready for sale. Never mark a physical tag programmed solely because the simulator opened.
7. Associate each physical product with its correct serial and private activation card; keep code concealed in sealed packaging. Never label it on the product exterior.
8. For prototyping only, use the simulator to test before chips arrive. The simulator does not program hardware. A controlled real pilot requires an accessible HTTPS server and stable domain.

Status workflow: Created → Printed → NFC programmed → Quality checked → Packaged → Ready for sale → Sold → Activated → Retired. Current operator tool supports manual status changes; enforce stricter transition/approval policies and immutable physical QC evidence before commercial manufacturing. Product families are fixed in the initial release, not configurable through a family editor. An administrator may replace a lost activation code for an unassigned, non-retired device from Inventory. Replacement invalidates the old code and downloads the new private credential once; keep it secure.
