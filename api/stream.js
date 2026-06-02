const { Readable } = require('stream');

export default async function handler(req, res) {
  // Новият линк към радиото
  const streamUrl = "http://79.98.108.170:8043/;";

  try {
    const response = await fetch(streamUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    // Взимаме оригиналния формат (MIME тип) директно от радио сървъра
    const contentType = response.headers.get('content-type') || 'audio/mpeg';

    // Задаваме заглавните части динамично
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    // Пренасочваме аудио потока в реално време към браузъра
    Readable.fromWeb(response.body).pipe(res);

  } catch (e) {
    res.status(500).send("Грешка при връзка с радио сървъра: " + e.message);
  }
}