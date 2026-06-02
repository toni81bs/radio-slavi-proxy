const http = require('http');

export default function handler(req, res) {
  // Новият Shoutcast линк
  const streamUrl = "http://79.98.108.170:8043/;";
  
  // Разбиваме линка на съставни части за улеснение на HTTP модула
  const url = new URL(streamUrl);

  const options = {
    hostname: url.hostname,
    port: url.port,
    path: url.pathname + url.search,
    method: 'GET',
    insecureHTTPParser: true, // ТОВА Е МАГИЯТА: Позволява четенето на ICY 200 OK
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  };

  // Правим заявката към радиото
  const request = http.request(options, (streamRes) => {
    // Взимаме оригиналния формат (при Shoutcast често е audio/aacp или audio/mpeg)
    const contentType = streamRes.headers['content-type'] || 'audio/mpeg';

    // Задаваме заглавните части към вашия браузър
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    // Пренасочваме аудио потока в реално време
    streamRes.pipe(res);
  });

  // Ако радиото спре или даде грешка
  request.on('error', (e) => {
    res.status(500).send("Грешка при връзка: " + e.message);
  });

  request.end();
}
