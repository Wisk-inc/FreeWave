require('dotenv').config();
const express = require('express');
const path = require('path');
const registry = require('./registry');
const { proxyRequest } = require('./balancer');

const app = express();
const PORT = process.env.HUB_PORT || process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Node Registration
app.post('/register', (req, res) => {
  const { node_url, node_name, location, max_bandwidth } = req.body;
  if (!node_url) return res.status(400).json({ error: 'node_url is required' });

  const id = registry.registerNode({ node_url, node_name, location, max_bandwidth });
  console.log(`Node registered: ${node_name} (${node_url})`);
  res.json({ success: true, node_id: id });
});

// Heartbeat
app.post('/heartbeat', (req, res) => {
  const { node_id, load, active_users } = req.body;
  const success = registry.updateHeartbeat(node_id, { load, active_users });
  res.json({ success });
});

// Unregister
app.delete('/unregister', (req, res) => {
  const { node_id } = req.body;
  registry.unregisterNode(node_id);
  res.json({ success: true });
});

// Health check
app.get('/health', (req, res) => {
  const nodes = registry.getNodes();
  res.json({ status: 'ok', online_nodes: nodes.length });
});

// Stats for dashboard
app.get('/stats', (req, res) => {
  res.json(registry.getStats());
});

// Node list
app.get('/nodes', (req, res) => {
  res.json(registry.getNodes());
});

// Proxy endpoint (centralized balancing)
app.get('/proxy', proxyRequest);

app.listen(PORT, () => {
  console.log(`FreeWave Hub running on port ${PORT}`);
});
