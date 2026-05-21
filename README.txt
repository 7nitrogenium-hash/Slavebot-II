ZZQW Discord Code Bot
=====================

Command:

/get-code

Fungsi:

- Command hanya berjalan di channel yang kamu tentukan lewat TARGET_CHANNEL_ID.
- Bot membuat kode akses ZZQW dengan algoritma yang sama seperti userscript generator.
- Bot menampilkan sisa waktu sampai daily reset berikutnya.


Setup lokal
-----------

Cara paling mudah di Windows:

1. Isi file .env.
2. Double-click install.bat untuk install dependency.
3. Double-click start.bat untuk register /get-code dan menjalankan bot.

Cara manual:

1. Install Node.js versi 22.12.0 atau lebih baru.
2. Buka terminal di folder ini:

   C:\Users\user\Videos\GREAT PROJECT\ZZQW-Discord-Code-Bot

3. Jalankan:

   npm install

4. Copy file .env.example menjadi .env.
5. Isi .env:

   DISCORD_TOKEN=token_bot_kamu
   CLIENT_ID=application_id_bot_kamu
   GUILD_ID=id_server_discord_kamu
   TARGET_CHANNEL_ID=id_channel_Get-code_kamu
   PUBLIC_REPLY=true

6. Register slash command ke server test:

   npm run deploy

7. Jalankan bot:

   npm start

8. Di Discord, masuk channel Get-code lalu pakai:

   /get-code


Cara mengambil ID
-----------------

1. Discord Settings > Advanced > aktifkan Developer Mode.
2. Klik kanan server kamu > Copy Server ID. Masukkan ke GUILD_ID.
3. Klik kanan channel Get-code > Copy Channel ID. Masukkan ke TARGET_CHANNEL_ID.
4. Discord Developer Portal > aplikasi bot kamu > General Information > copy Application ID. Masukkan ke CLIENT_ID.
5. Discord Developer Portal > Bot > Reset Token atau Copy Token. Masukkan ke DISCORD_TOKEN.


Register slash command
----------------------

Slash command tidak otomatis muncul hanya karena bot online.

Project ini punya script:

npm run deploy

Script itu mengirim definisi command /get-code ke Discord untuk server dengan GUILD_ID. Untuk testing, guild command biasanya muncul cepat. Jalankan npm run deploy lagi setiap kamu mengubah nama command, deskripsi, atau opsi command.


Railway nanti
-------------

Untuk deploy ke Railway:

1. Upload project ini ke GitHub.
2. Buat project baru di Railway dari repo GitHub itu.
3. Tambahkan Variables:

   DISCORD_TOKEN
   CLIENT_ID
   GUILD_ID
   TARGET_CHANNEL_ID
   PUBLIC_REPLY

4. Start command:

   npm start

5. Untuk register command di Railway, kamu bisa tetap jalankan npm run deploy dari laptop, karena command hanya perlu didaftarkan ke Discord API, bukan harus dari server Railway.


Catatan
-------

Bot akan aktif selama process Node.js berjalan. Kalau kamu menjalankan di laptop, bot mati saat laptop mati, sleep, internet putus, atau terminal ditutup. Kalau di Railway/VPS, bot bisa aktif nonstop selama service hosting-nya berjalan.
