class Registry {
  constructor() {
    this.nodes = new Map();
    this.history = new Array(24).fill(0);
    this.stats = {
      totalBandwidth: 0,
      totalUsersServed: 0
    };

    // Rotate history every hour
    setInterval(() => {
        this.history.shift();
        const currentUsers = Array.from(this.nodes.values()).reduce((sum, n) => sum + (n.active_users || 0), 0);
        this.history.push(currentUsers);
    }, 3600000);
  }

  registerNode(nodeData) {
    const id = nodeData.node_url;
    this.nodes.set(id, {
      ...nodeData,
      id,
      lastSeen: Date.now(),
      status: 'active',
      load: 0,
      active_users: 0,
      uptime: 0,
      startTime: Date.now()
    });
    return id;
  }

  updateHeartbeat(id, stats) {
    if (this.nodes.has(id)) {
      const node = this.nodes.get(id);
      node.lastSeen = Date.now();
      node.load = stats.load || 0;
      node.active_users = stats.active_users || 0;
      node.uptime = Math.floor((Date.now() - node.startTime) / 1000);

      // Update global stats
      this.stats.totalUsersServed += 1; // Simplified increment
      return true;
    }
    return false;
  }

  unregisterNode(id) {
    return this.nodes.delete(id);
  }

  getNodes() {
    this.cleanup();
    return Array.from(this.nodes.values());
  }

  cleanup() {
    const now = Date.now();
    for (const [id, node] of this.nodes.entries()) {
      if (now - node.lastSeen > 60000) {
        this.nodes.delete(id);
      }
    }
  }

  getStats() {
    const nodes = this.getNodes();
    const countries = {};
    nodes.forEach(n => {
      if (n.location) {
        countries[n.location] = (countries[n.location] || 0) + 1;
      }
    });

    return {
      totalNodes: nodes.length,
      totalUsers: nodes.reduce((sum, n) => sum + (n.active_users || 0), 0),
      totalBandwidth: Math.floor(this.stats.totalBandwidth / (1024 * 1024 * 1024)), // in GB
      totalUsersServed: this.stats.totalUsersServed,
      countries: countries,
      usersOverLast24h: this.history
    };
  }
}

module.exports = new Registry();
