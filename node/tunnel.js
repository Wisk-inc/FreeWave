const { spawn } = require('child_process');
const EventEmitter = require('events');
const fs = require('fs');
const https = require('https');
const os = require('os');
const path = require('path');

class TunnelManager extends EventEmitter {
  constructor(port) {
    super();
    this.port = port;
    this.binPath = path.join(__dirname, os.platform() === 'win32' ? 'cloudflared.exe' : 'cloudflared');
  }

  async start() {
    await this.ensureBinary();
    this.run();
  }

  async ensureBinary() {
    if (fs.existsSync(this.binPath)) return;

    console.log('Downloading cloudflared...');
    const platform = os.platform();
    const arch = os.arch();
    let url = '';

    if (platform === 'linux') {
      url = arch === 'x64' ? 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64' :
            arch === 'arm' || arch === 'arm64' ? 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm' : '';
    } else if (platform === 'darwin') {
      // MacOS download is usually a binary directly now, or at least we should avoid .tgz if we can't extract easily
      url = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-darwin-amd64';
    } else if (platform === 'win32') {
      url = 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe';
    }

    if (!url) throw new Error(`Unsupported platform: ${platform} ${arch}`);

    return new Promise((resolve, reject) => {
      const download = (downloadUrl) => {
        https.get(downloadUrl, (response) => {
          if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
            download(response.headers.location);
            return;
          }
          if (response.statusCode !== 200) {
            reject(new Error(`Failed to download: ${response.statusCode}`));
            return;
          }
          const file = fs.createWriteStream(this.binPath);
          response.pipe(file);
          file.on('finish', () => {
            file.close();
            if (platform !== 'win32') fs.chmodSync(this.binPath, '755');
            resolve();
          });
          file.on('error', (err) => {
            fs.unlink(this.binPath, () => reject(err));
          });
        }).on('error', reject);
      };
      download(url);
    });
  }

  run() {
    console.log(`Starting tunnel on port ${this.port}...`);
    const child = spawn(this.binPath, ['tunnel', '--url', `http://localhost:${this.port}`]);

    child.stdout.on('data', (data) => this.parseOutput(data.toString()));
    child.stderr.on('data', (data) => this.parseOutput(data.toString()));

    child.on('close', (code) => {
      console.log(`Tunnel process exited with code ${code}`);
      setTimeout(() => this.run(), 5000); // Restart on failure
    });
  }

  parseOutput(data) {
    const match = data.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (match) {
      const url = match[0];
      console.log(`Tunnel ready: ${url}`);
      this.emit('tunnel-ready', url);
    }
  }
}

module.exports = TunnelManager;
