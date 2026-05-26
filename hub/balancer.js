const registry = require('./registry');
const axios = require('axios');

async function proxyRequest(req, res) {
  const targetUrl = req.query.url;
  if (!targetUrl) {
    return res.status(400).send('Missing url parameter');
  }

  const nodes = registry.getNodes().filter(n => n.load < 80);
  if (nodes.length === 0) {
    return res.status(503).send('No healthy nodes available');
  }

  // Sort by load and pick the lowest
  nodes.sort((a, b) => a.load - b.load);

  for (const node of nodes) {
    try {
      // In a real scenario, we might want to redirect or pipe the request
      // For this simplified version, let's assume we redirect or the frontend handles it.
      // But the instructions say "Forward request through it" and "Return response to user".

      // However, link rewriting is done by the node.
      // So if the hub just pipes, it might work if the node handles the rewriting.

      const response = await axios({
        method: req.method,
        url: `${node.node_url}/proxy`,
        params: { url: targetUrl },
        headers: { ...req.headers, host: new URL(node.node_url).host },
        responseType: 'stream',
        validateStatus: false
      });

      res.set(response.headers);
      res.status(response.status);
      response.data.pipe(res);
      return;
    } catch (err) {
      console.error(`Node ${node.id} failed, trying next...`, err.message);
      continue;
    }
  }

  res.status(502).send('All nodes failed to handle the request');
}

module.exports = { proxyRequest };
