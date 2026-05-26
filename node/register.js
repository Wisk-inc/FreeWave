const axios = require('axios');

async function getLocation() {
  try {
    const res = await axios.get('https://ipapi.co/json/');
    return res.data.country_name || 'Unknown';
  } catch (e) {
    return 'Unknown';
  }
}

async function registerNode(hubUrl, nodeData) {
  try {
    const location = await getLocation();
    const payload = {
      ...nodeData,
      location
    };
    const res = await axios.post(`${hubUrl}/register`, payload);
    return res.data.node_id;
  } catch (e) {
    console.error('Registration failed:', e.message);
    return null;
  }
}

async function sendHeartbeat(hubUrl, nodeId, getStats) {
  try {
    const stats = await getStats();
    await axios.post(`${hubUrl}/heartbeat`, {
      node_id: nodeId,
      load: stats.load,
      active_users: stats.active_users
    });
  } catch (e) {
    console.error('Heartbeat failed:', e.message);
  }
}

async function unregisterNode(hubUrl, nodeId) {
  try {
    await axios.delete(`${hubUrl}/unregister`, { data: { node_id: nodeId } });
  } catch (e) {
    console.error('Unregistration failed:', e.message);
  }
}

module.exports = { registerNode, sendHeartbeat, unregisterNode };
