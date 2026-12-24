# Portofolio

## Coba di komputer
    npx serve public
Buka alamat `localhost` yang muncul. Selama `config.js` kosong, tombol ✎ membuka **mode coba**:
perubahan hanya tersimpan di browser ini.

## Online (sekali saja)
1. https://console.firebase.google.com > **Add project** (project BARU, jangan pakai project Timeles).
2. Tambahkan **Web App**, salin config-nya ke `public/config.js`.
3. **Authentication** > Sign-in method > aktifkan **Email/Password**.
4. Tab **Users** > **Add user** (email + password kamu), lalu salin **User UID**.
5. Tempel UID itu ke `firestore.rules`.
6. **Firestore Database** > Create database > production mode.
7. Di folder ini:

       npm install -g firebase-tools
       firebase login
       firebase use --add
       firebase deploy

Alamat website muncul setelah "Deploy complete!". Bagikan alamat itu.

## Perbarui website
    firebase deploy --only hosting
Mengubah teks, foto, projek, atau kontak tidak perlu deploy: cukup masuk lewat tombol ✎.
