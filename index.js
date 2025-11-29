/*
  Простой backend для обработки фотографий.
  Комментарии и тексты — на русском.
*/
const express = require('express');
const fetch = require('node-fetch');
const multer = require('multer');
const FormData = require('form-data');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');

require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({ dest: '/tmp' });
const app = express();
app.use(express.json());

async function uploadToCloudinary(filePath) {
  return cloudinary.uploader.upload(filePath, { folder: 'photoai' });
}

// Endpoint /process: принимает файл и параметр mode (swap|inpaint|restore)
app.post('/process', upload.single('photo'), async (req, res) => {
  const { mode } = req.body;
  try {
    const filePath = req.file.path;
    const uploadRes = await uploadToCloudinary(filePath);
    const imageUrl = uploadRes.secure_url;

    let hfEndpoint;
    if (mode === 'swap') hfEndpoint = process.env.HF_FACE_SWAP_ENDPOINT;
    else if (mode === 'inpaint') hfEndpoint = process.env.HF_INPAINT_ENDPOINT;
    else if (mode === 'restore') hfEndpoint = process.env.HF_RESTORE_ENDPOINT;
    else return res.status(400).json({ error: 'Неизвестный режим: ' + mode });

    const hfResponse = await fetch(hfEndpoint, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${process.env.HF_API_TOKEN || ''}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ image: imageUrl })
    });

    if (!hfResponse.ok) {
      const txt = await hfResponse.text();
      return res.status(500).json({ error: 'Ошибка от HF', details: txt });
    }

    const result = await hfResponse.json();
    if (result.base64_image) {
      const b64 = result.base64_image.replace(/^data:image\/(png|jpeg);base64,/, '');
      const outPath = `/tmp/out_${Date.now()}.png`;
      fs.writeFileSync(outPath, b64, 'base64');
      const up = await uploadToCloudinary(outPath);
      return res.json({ url: up.secure_url });
    }
    if (result.url) return res.json({ url: result.url });
    return res.json({ raw: result });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e) });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Сервер запущен на порту', PORT));
