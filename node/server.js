require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const http = require('http');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 11434;

// Track stats
let activeUsers = 0;
let totalDataServed = 0;

app.get('/ping', (req, res) => res.sendStatus(200));

app.get('/stats', (req, res) => {
  const load = Math.min(100, Math.floor((activeUsers / 50) * 100));
  res.json({
    load,
    active_users: activeUsers,
    total_data: totalDataServed
  });
});

app.get('/proxy', async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send('URL is required');

  activeUsers++;
  console.log(`Proxying: ${targetUrl}`);

  let response;
  try {
    response = await axios({
      method: 'get',
      url: targetUrl,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': '*/*',
        'Range': req.headers.range,
        'Accept-Encoding': 'identity' // Avoid compression for easier rewriting
      },
      responseType: 'stream',
      validateStatus: false
    });

    const contentType = response.headers['content-type'] || '';
    res.set('Content-Type', contentType);
    if (response.headers['content-range']) res.set('Content-Range', response.headers['content-range']);
    if (response.headers['accept-ranges']) res.set('Accept-Ranges', response.headers['accept-ranges']);
    if (response.headers['content-length']) res.set('Content-Length', response.headers['content-length']);
    res.status(response.status);

    if (contentType.includes('text/html')) {
      let chunks = [];
      response.data.on('data', chunk => chunks.push(chunk));
      response.data.on('end', () => {
        let html = Buffer.concat(chunks).toString();
        const $ = cheerio.load(html);

        $('a, img, script, link, form').each((i, el) => {
          const attr = el.tagName === 'a' || el.tagName === 'link' || el.tagName === 'form' ? 'href' : 'src';
          if (el.tagName === 'form') {
              const action = $(el).attr('action');
              if (action) {
                  try {
                      $(el).attr('action', `/proxy?url=${encodeURIComponent(new URL(action, targetUrl).href)}`);
                  } catch (e) {}
              }
              return;
          }
          const val = $(el).attr(attr);
          if (val) {
            try {
              const absoluteUrl = new URL(val, targetUrl).href;
              $(el).attr(attr, `/proxy?url=${encodeURIComponent(absoluteUrl)}`);
            } catch (e) {}
          }
        });

        res.send($.html());
      });
    } else if (contentType.includes('text/css')) {
      let chunks = [];
      response.data.on('data', chunk => chunks.push(chunk));
      response.data.on('end', () => {
        let css = Buffer.concat(chunks).toString();
        const rewrittenCss = css.replace(/url\(['"]?([^'"]+)['"]?\)/g, (match, p1) => {
          try {
            const absoluteUrl = new URL(p1, targetUrl).href;
            return `url("/proxy?url=${encodeURIComponent(absoluteUrl)}")`;
          } catch (e) { return match; }
        });
        res.send(rewrittenCss);
      });
    } else if (contentType.includes('javascript')) {
        let chunks = [];
        response.data.on('data', chunk => chunks.push(chunk));
        response.data.on('end', () => {
          let js = Buffer.concat(chunks).toString();
          const rewrittenJs = js.replace(/(https?:\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s'"]*)/gi, (match) => {
              if (match.includes(req.headers.host) || match.includes('trycloudflare.com')) return match;
              return `/proxy?url=${encodeURIComponent(match)}`;
          });
          res.send(rewrittenJs);
        });
    } else {
      response.data.pipe(res);
      response.data.on('data', chunk => {
          totalDataServed += chunk.length;
      });
    }
  } catch (err) {
    if (!res.headersSent) res.status(500).send('Proxy error: ' + err.message);
  } finally {
    if (response && response.data) {
        response.data.on('close', () => { activeUsers = Math.max(0, activeUsers - 1); });
    } else {
        activeUsers = Math.max(0, activeUsers - 1);
    }
  }
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Proxy Node running on port ${PORT}`);
    });
}

module.exports = app;
