# Wordlay

A pastel word board game for 1 to 4 players, in English, Afrikaans or both. By Houtenhuiz Development Studio.

- `app/src/main/assets/web` holds the whole game (rules, screens, dictionaries).
- `MainActivity.java` shows it, and `Radio.java` connects phones with Nearby Connections (Bluetooth and Wi-Fi, no internet).
- Every push to `main` tests the rules, builds a signed APK and puts it under Releases.

To sign with the studio key, add the repository secrets `HOUTENHUIZ_KEYSTORE_BASE64` and `HOUTENHUIZ_STORE_PASSWORD`.

Word lists and meanings have their own licences: see `app/src/main/assets/web/licences`. The Afrikaans meanings (`meanings-af.csv`) are GPL 2.
