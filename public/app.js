document.addEventListener('DOMContentLoaded', () => {
    let selectedNodeUrl = null;
    let stats = {};
    let nodes = [];

    // Elements
    const totalNodesEl = document.getElementById('total-nodes');
    const totalUsersEl = document.getElementById('total-users');
    const nodeCountHeaderEl = document.getElementById('node-count-header');
    const nodeListEl = document.getElementById('node-list');
    const totalBwEl = document.getElementById('total-bw');
    const totalUsersServedEl = document.getElementById('total-users-served');
    const countryCountEl = document.getElementById('country-count');

    const cardNodesEl = document.getElementById('card-nodes');
    const cardUsersEl = document.getElementById('card-users');
    const cardBwEl = document.getElementById('card-bw');
    const cardUptimeEl = document.getElementById('card-uptime');

    const statsView = document.getElementById('stats-view');
    const browserView = document.getElementById('browser-view');
    const browseBtn = document.getElementById('browse-btn');
    const contributeBtn = document.getElementById('contribute-btn');
    const contributeModal = document.getElementById('contribute-modal');
    const closeModal = document.querySelector('.close-modal');

    const urlInput = document.getElementById('url-input');
    const goBtn = document.getElementById('go-btn');
    const iframe = document.getElementById('browser-iframe');
    const selectedNodeNameEl = document.getElementById('selected-node-name');
    const badgeNodeNameEl = document.getElementById('badge-node-name');
    const iframeBadge = document.getElementById('iframe-badge');

    // Initial Fetch
    fetchData();
    setInterval(fetchData, 10000);

    async function fetchData() {
        try {
            const [statsRes, nodesRes] = await Promise.all([
                fetch('/stats'),
                fetch('/nodes')
            ]);
            stats = await statsRes.json();
            nodes = await nodesRes.json();

            updateUI();
        } catch (err) {
            console.error('Error fetching data:', err);
        }
    }

    function updateUI() {
        // Animate numbers
        animateNumber(totalNodesEl, stats.totalNodes);
        animateNumber(totalUsersEl, stats.totalUsers);
        animateNumber(cardNodesEl, stats.totalNodes);
        animateNumber(cardUsersEl, stats.totalUsers);

        nodeCountHeaderEl.textContent = stats.totalNodes;
        totalBwEl.textContent = `${stats.totalBandwidth || 0} GB`;
        totalUsersServedEl.textContent = stats.totalUsersServed || 0;
        countryCountEl.textContent = Object.keys(stats.countries || {}).length;

        cardBwEl.textContent = `${stats.totalBandwidth || 0} GB`;

        renderNodes();
        renderMap();
        drawGraph(stats.usersOverLast24h || []);
    }

    function animateNumber(el, value) {
        const start = parseInt(el.textContent) || 0;
        const duration = 1000;
        let startTime = null;

        function step(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            el.textContent = Math.floor(progress * (value - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        }
        window.requestAnimationFrame(step);
    }

    function renderNodes() {
        nodeListEl.innerHTML = '';
        nodes.forEach(node => {
            const card = document.createElement('div');
            card.className = `node-card ${getNodeStatusClass(node.load)}`;
            if (selectedNodeUrl === node.node_url) card.classList.add('selected');

            card.innerHTML = `
                <div class="node-name">
                    <span>${node.node_name}</span>
                    ${selectedNodeUrl === node.node_url ? '<span style="font-size:0.6rem; color:var(--accent-color)">YOU ARE USING THIS</span>' : ''}
                </div>
                <div class="node-loc">📍 ${node.location || 'Unknown'}</div>
                <div class="node-stats">
                    <span>↑ ${node.load}% Load</span>
                    <span>👥 ${node.active_users || 0} users</span>
                </div>
                <div class="load-bar-bg">
                    <div class="load-bar-fill" style="width: ${node.load}%"></div>
                </div>
                <div style="font-size: 0.6rem; color: #666; margin-top: 5px;">
                    ⏱ Online: ${formatUptime(node.uptime)}
                </div>
            `;

            card.onclick = () => selectNode(node);
            nodeListEl.appendChild(card);
        });
    }

    function getNodeStatusClass(load) {
        if (load < 60) return 'healthy';
        if (load < 80) return 'busy';
        return 'overloaded';
    }

    function formatUptime(seconds) {
        if (!seconds) return '0s';
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return `${h}h ${m}m ${s}s`;
    }

    function selectNode(node) {
        selectedNodeUrl = node.node_url;
        selectedNodeNameEl.textContent = node.node_name;
        badgeNodeNameEl.textContent = node.node_name;

        statsView.classList.add('hidden');
        browserView.classList.remove('hidden');
        iframeBadge.classList.remove('hidden');

        renderNodes(); // Refresh selection
    }

    function renderMap() {
        const list = document.getElementById('location-list');
        if (!list) return;
        list.innerHTML = '';
        for (const [country, count] of Object.entries(stats.countries || {})) {
            const item = document.createElement('div');
            item.style.padding = '5px 0';
            item.style.fontSize = '0.8rem';
            item.innerHTML = `🏁 ${country}: <strong>${count} nodes</strong>`;
            list.appendChild(item);
        }
    }

    function drawGraph(data) {
        const canvas = document.getElementById('usage-graph');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const width = canvas.offsetWidth;
        const height = canvas.offsetHeight;
        canvas.width = width;
        canvas.height = height;

        ctx.clearRect(0, 0, width, height);
        ctx.strokeStyle = '#00f5a0';
        ctx.lineWidth = 2;
        ctx.beginPath();

        const stepX = width / (data.length - 1);
        const maxVal = Math.max(...data, 100);

        data.forEach((val, i) => {
            const x = i * stepX;
            const y = height - (val / maxVal) * height;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        ctx.stroke();

        // Gradient fill
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, 'rgba(0, 245, 160, 0.3)');
        grad.addColorStop(1, 'rgba(0, 245, 160, 0)');
        ctx.fillStyle = grad;
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.fill();
    }

    // Navigation
    browseBtn.onclick = () => {
        statsView.classList.add('hidden');
        browserView.classList.remove('hidden');
        if (!selectedNodeUrl && nodes.length > 0) {
            selectNode(nodes[0]);
        }
    };

    goBtn.onclick = navigate;
    urlInput.onkeypress = (e) => { if (e.key === 'Enter') navigate(); };

    function navigate() {
        let url = urlInput.value.trim();
        if (!url) return;

        if (!url.includes('.')) {
            url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
        } else if (!url.startsWith('http')) {
            url = `https://${url}`;
        }

        const proxyUrl = `${selectedNodeUrl || ''}/proxy?url=${encodeURIComponent(url)}`;
        iframe.src = proxyUrl;

        // Simulated loading bar
        const bar = document.getElementById('loading-bar');
        bar.style.width = '0%';
        bar.style.height = '3px';
        bar.style.backgroundColor = 'var(--accent-color)';
        bar.style.transition = 'width 2s';
        setTimeout(() => bar.style.width = '90%', 10);

        iframe.onload = () => {
            bar.style.width = '100%';
            setTimeout(() => bar.style.width = '0%', 500);
        };
    }

    document.getElementById('nav-home').onclick = () => {
        browserView.classList.add('hidden');
        statsView.classList.remove('hidden');
    };

    document.getElementById('nav-refresh').onclick = () => {
        iframe.src = iframe.src;
    };

    // Modal
    contributeBtn.onclick = () => contributeModal.classList.remove('hidden');
    closeModal.onclick = () => contributeModal.classList.add('hidden');
    window.onclick = (e) => { if (e.target == contributeModal) contributeModal.classList.add('hidden'); };

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
            btn.classList.add('active');
            document.getElementById(`${btn.dataset.tab}-tab`).classList.remove('hidden');
        };
    });
});
