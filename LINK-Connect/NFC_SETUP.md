# NFC programming and verification

Each device stores an HTTPS URI in an NDEF record. The public URL includes only the public identifier; the private activation code is entered separately by the owner.

1. In the manufacturing workstation select an unactivated device and copy its permanent NFC URL.
2. On an NFC-capable phone open a compatible external NFC writer application. Choose a URI/URL NDEF record (not plain text).
3. Paste the exact permanent URL. Follow the app's write instructions and hold your tag near the phone's NFC antenna until it confirms the write.
4. Read the tag back with the writer app, compare the URL to the workstation, and open it in the phone browser. QR code verification can also be used.
5. Test on supported iPhone and Android phones. On some Android devices NFC must be enabled; older iPhones may require an NFC reader workflow. Check compatibility with your tag and handset.
6. Record the manufacturing result only after verification or explicitly record a simulated result as a simulation in notes. The simulator cannot write physical tags.
7. Do not permanently lock/format physical tags until you have verified the correct URL and tested the strategy.

Web NFC is not implemented; compatible external writer is the fallback. iPhone and desktop browsers should not be assumed to support Web NFC writing.

A phone's localhost is the phone itself, not your Mac. The local demo runs on the computer. Field testing real tags requires an accessible HTTPS deployment, fixed base domain, and the correct server. Do not program commercial tags yet. Link URLs are public and can be copied. No NFC hardware GPS.
