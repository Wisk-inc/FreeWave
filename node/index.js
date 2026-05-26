require('dotenv').config();
const app = require('./server');
const TunnelManager = require('./tunnel');
const { registerNode, sendHeartbeat, unregisterNode } = require('./register');
const axios = require('axios');

const PORT = process.env.PORT || 11434;
const HUB_URL = process.env.HUB_URL;
let nodeId = null;

app.listen(PORT, async () => {
  console.log(`Node server started on port ${PORT}`);

  const tunnel = new TunnelManager(PORT);
  tunnel.start();

  tunnel.on('tunnel-ready', async (url) => {
    nodeId = await registerNode(HUB_URL, {
      node_url: url,
      node_name: process.env.NODE_NAME || 'Unnamed Node',
      max_bandwidth: process.env.MAX_BANDWIDTH || 500
    });

    if (nodeId) {
      console.log(`Registered to hub as ${nodeId}`);

      setInterval(async () => {
        await sendHeartbeat(HUB_URL, nodeId, async () => {
          const res = await axios.get(`http://localhost:${PORT}/stats`);
          return res.data;
        });
      }, 25000);
    }
  });
});

process.on('SIGINT', async () => {
  if (nodeId) {
    await unregisterNode(HUB_URL, nodeId);
  }
  process.exit();
});
