const net = require('net');

export default function handler(req, res) {
  // Твърдо задаваме адреса и порта на Shoutcast сървъра
  const host = "79.98.108.170";
  const port = 8043;
  const path = "/;";

  // Създаваме сурова TCP връзка към радио сървъра
  const client = net.createConnection({ host: host, port: port }, () => {
    // Изпращаме ръчно изработена HTTP заявка
    client.write(`GET ${path} HTTP/1.0\r\n`);
    client.write(`Host: ${host}:${port}\r\n`);
    client.write(`User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36\r\n`);
    client.write(`Accept: */*\r\n\r\n`);
  });

  let headersRemoved = false;
  let buffer = Buffer.alloc(0);

  client.on('data', (chunk) => {
    if (!headersRemoved) {
      // Събираме първоначалните данни, докато намерим края на заглавията
      buffer = Buffer.concat([buffer, chunk]);
      
      let headerEndIndex = buffer.indexOf('\r\n\r\n');
      let delimiterLength = 4;
      
      if (headerEndIndex === -1) {
        headerEndIndex = buffer.indexOf('\n\n');
        delimiterLength = 2;
      }

      // Когато открием края на Shoutcast заглавията:
      if (headerEndIndex !== -1) {
        headersRemoved = true;

        // Извличаме оригиналния аудио формат (MIME тип) от радиото, ако съществува
        const headerText = buffer.subarray(0, headerEndIndex).toString('ascii');
        const match = headerText.match(/content-type:\s*([^\r\n]+)/i);
        const contentType = match ? match[1].trim() : 'audio/mpeg';

        // Изпращаме стандартни, валидни HTTP заглавия към вашия браузър
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Content-Type', contentType);
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

        // Взимаме само аудио данните (всичко след заглавията) и ги пускаме към сайта
        const bodyChunk = buffer.subarray(headerEndIndex + delimiterLength);
        if (bodyChunk.length > 0) {
          res.write(bodyChunk);
        }
      }
    } else {
      // След като заглавията са премахнати, прехвърляме потока директно в реално време
      res.write(chunk);
    }
  });

  client.on('end', () => {
    res.end();
  });

  client.on('error', (err) => {
    if (!res.headersSent) {
      res.status(500).send("Грешка при сурова връзка: " + err.message);
    }
    res.end();
  });

  // Ако потребителят затвори плеъра или спре радиото, затваряме и TCP връзката веднага
  req.on('close', () => {
    client.destroy();
  });
}
