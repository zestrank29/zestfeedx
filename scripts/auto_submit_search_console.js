const https = require('https');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const SEED_FILE = path.join(__dirname, '../frontend/src/data/seedArticles.ts');
const HOST = 'zestfeedx.com';
const INDEXNOW_KEY = '3c6e94f8a12948bb95d0df8a8c91a0b3';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;

// 1. Ping Google and Bing sitemap endpoints
function pingSitemap(engine, pingUrl) {
  return new Promise((resolve) => {
    https.get(pingUrl, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log(`[${engine} Ping] Status: ${res.statusCode} | URL: ${pingUrl}`);
        resolve({ engine, status: res.statusCode });
      });
    }).on('error', (err) => {
      console.warn(`[${engine} Ping Failed] ${err.message}`);
      resolve({ engine, status: 'error', error: err.message });
    });
  });
}

// 2. Submit URLs to IndexNow (Bing, Yandex, Seznam, Naver)
function submitToIndexNow(urls) {
  return new Promise((resolve) => {
    const payload = JSON.stringify({
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList: urls
    });

    const options = {
      hostname: 'www.bing.com',
      port: 443,
      path: '/indexnow',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = https.request(options, (res) => {
      let respData = '';
      res.on('data', chunk => respData += chunk);
      res.on('end', () => {
        console.log(`[IndexNow Submission] Status: ${res.statusCode} (Submitted ${urls.length} URLs for instant indexing)`);
        resolve({ status: res.statusCode, data: respData });
      });
    });

    req.on('error', (e) => {
      console.warn(`[IndexNow Error] ${e.message}`);
      resolve({ status: 'error', error: e.message });
    });

    req.write(payload);
    req.end();
  });
}

async function main() {
  console.log("==================================================");
  console.log("🚀 INITIATING AUTOMATED SEARCH CONSOLE & ENGINE SUBMISSION");
  console.log("==================================================");

  // Read URLs from seedArticles (supports quoted or unquoted keys)
  const raw = fs.readFileSync(SEED_FILE, 'utf8');
  const slugRegex = /["']?slug["']?:\s*[`'"]([^`'"]+)[`'"]/g;
  const urls = [
    `https://${HOST}/`,
    `https://${HOST}/hi/`,
    `https://${HOST}/explainers/`,
    `https://${HOST}/category/health/`,
    `https://${HOST}/category/cricket/`,
    `https://${HOST}/category/markets/`,
    `https://${HOST}/category/tech/`,
    `https://${HOST}/category/india/`,
    `https://${HOST}/category/politics/`,
    `https://${HOST}/category/world/`,
    `https://${HOST}/category/sports/`,
    `https://${HOST}/category/festivals/`,
    `https://${HOST}/category/entertainment/`,
  ];

  let match;
  while ((match = slugRegex.exec(raw)) !== null) {
    urls.push(`https://${HOST}/article/${match[1]}/`);
  }

  console.log(`Discovered ${urls.length} total URLs to submit.`);

  // 1. Google Search Console sitemap pings
  console.log("\n📡 Pinging Google Search Console Sitemaps...");
  await pingSitemap('Google (Main Sitemap)', `https://www.google.com/ping?sitemap=https://${HOST}/sitemap.xml`);
  await pingSitemap('Google (News Sitemap)', `https://www.google.com/ping?sitemap=https://${HOST}/news-sitemap.xml`);

  // 2. Bing / Yahoo sitemap pings
  console.log("\n📡 Pinging Microsoft Bing Sitemaps...");
  await pingSitemap('Bing (Main Sitemap)', `https://www.bing.com/ping?sitemap=https://${HOST}/sitemap.xml`);
  await pingSitemap('Bing (News Sitemap)', `https://www.bing.com/ping?sitemap=https://${HOST}/news-sitemap.xml`);

  // 3. IndexNow real-time push (https://api.indexnow.org/indexnow)
  console.log("\n⚡ Submitting URLs to IndexNow Protocol for Instant Crawl...");
  await submitToIndexNow(urls.slice(0, 500));

  // 4. Google Indexing API (if GOOGLE_INDEXING_CREDENTIALS_JSON or local config/google-service-account.json is present)
  const localCredPath = path.join(__dirname, '../config/google-service-account.json');
  const credJson = process.env.GOOGLE_INDEXING_CREDENTIALS_JSON || (fs.existsSync(localCredPath) ? fs.readFileSync(localCredPath, 'utf8') : '');
  if (credJson) {
    try {
      const creds = JSON.parse(credJson);
      const now = Math.floor(Date.now() / 1000);
      const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
      const claim = Buffer.from(JSON.stringify({
        iss: creds.client_email,
        scope: 'https://www.googleapis.com/auth/indexing',
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now,
      })).toString('base64url');
      const sign = crypto.createSign('RSA-SHA256');
      sign.update(`${header}.${claim}`);
      const jwt = `${header}.${claim}.${sign.sign(creds.private_key, 'base64url')}`;
      const tokenBody = `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${encodeURIComponent(jwt)}`;
      const tokenResp = await new Promise((resolve, reject) => {
        const req = https.request('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(tokenBody) }
        }, (res) => {
          let d = '';
          res.on('data', c => d += c);
          res.on('end', () => resolve(JSON.parse(d)));
        });
        req.on('error', reject);
        req.write(tokenBody);
        req.end();
      });
      if (tokenResp.access_token) {
        const targetUrls = urls.slice(0, 25);
        for (const u of targetUrls) {
          const body = JSON.stringify({ url: u, type: 'URL_UPDATED' });
          await new Promise((resolve) => {
            const req = https.request('https://indexing.googleapis.com/v3/urlNotifications:publish', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${tokenResp.access_token}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
              }
            }, (res) => {
              res.resume();
              res.on('end', () => resolve(res.statusCode));
            });
            req.on('error', () => resolve('error'));
            req.write(body);
            req.end();
          });
        }
        console.log(`[Google Indexing API] Submitted ${targetUrls.length} URLs.`);
      }
    } catch (err) {
      console.warn('[Google Indexing API] Skipped:', err.message);
    }
  } else {
    console.log('[Google Indexing API] GOOGLE_INDEXING_CREDENTIALS_JSON not set; relying on sitemap.xml & news-sitemap.xml.');
  }

  console.log("\n✅ Automated Search Console & Engine submission completed successfully!");
}

main();
