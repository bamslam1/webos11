    const APPS = {
      explorer: { title: 'File Explorer', icon: '📁', width: 580, height: 380 },
      notepad: { title: 'Notepad', icon: '📝', width: 500, height: 360 },
      calculator: { title: 'Calculator', icon: '🧮', width: 340, height: 440 },
      settings: { title: 'Settings', icon: '⚙️', width: 520, height: 380 }
    };

    const openWindows = {};
    let topZ = 10;

    const desktop = document.getElementById('desktop');
    const startMenu = document.getElementById('start-menu');
    const startBtn = document.getElementById('start-btn');
    const startSearch = document.getElementById('start-search');
    const pinnedGrid = document.getElementById('pinned-grid');
    const contextMenu = document.getElementById('context-menu');

    // Populate Start Menu Pinned Apps
    function renderPinned(filter = '') {
      pinnedGrid.innerHTML = '';
      Object.entries(APPS).forEach(([key, app]) => {
        if (!app.title.toLowerCase().includes(filter.toLowerCase())) return;
        const item = document.createElement('div');
        item.className = 'pinned-app';
        item.innerHTML = `<div class="app-icon">${app.icon}</div><span>${app.title}</span>`;
        item.onclick = () => {
          toggleStart(false);
          openApp(key);
        };
        pinnedGrid.appendChild(item);
      });
    }
    renderPinned();

    // Start Menu & Search Controls
    function toggleStart(forceState, focusInput = false) {
      const next = typeof forceState === 'boolean' ? forceState : !startMenu.classList.contains('open');
      startMenu.classList.toggle('open', next);
      startBtn.classList.toggle('active', next);
      if (next && focusInput) {
        setTimeout(() => startSearch.focus(), 40);
      }
    }

    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleStart();
    });

    document.getElementById('search-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleStart(true, true);
    });

    startSearch.addEventListener('input', (e) => renderPinned(e.target.value));

    // Focus & Taskbar State
    function focusWindow(appId) {
      const win = openWindows[appId];
      if (!win) return;
      win.style.display = 'flex';
      win.style.zIndex = ++topZ;
      document.querySelectorAll('.tb-icon[data-app]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.app === appId);
      });
    }

    // Window Creation & Management
    function openApp(appId) {
      if (openWindows[appId]) {
        focusWindow(appId);
        return;
      }
      const cfg = APPS[appId];
      if (!cfg) return;

      const win = document.createElement('div');
      win.className = 'window';
      win.style.width = cfg.width + 'px';
      win.style.height = cfg.height + 'px';
      win.style.left = (70 + Object.keys(openWindows).length * 28) + 'px';
      win.style.top = (45 + Object.keys(openWindows).length * 24) + 'px';
      win.style.zIndex = ++topZ;

      win.innerHTML = `
        <div class="window-header">
          <div class="window-title"><span>${cfg.icon}</span><span>${cfg.title}</span></div>
          <div class="window-controls">
            <button class="win-btn min" title="Minimize">—</button>
            <button class="win-btn max" title="Maximize">□</button>
            <button class="win-btn close" title="Close">✕</button>
          </div>
        </div>
        <div class="window-body" id="body-${appId}"></div>
      `;

      desktop.appendChild(win);
      openWindows[appId] = win;

      const tbBtn = document.querySelector(`.tb-icon[data-app="${appId}"]`);
      if (tbBtn) tbBtn.classList.add('running', 'active');

      win.addEventListener('mousedown', () => focusWindow(appId));

      win.querySelector('.min').onclick = (e) => {
        e.stopPropagation();
        win.style.display = 'none';
        if (tbBtn) tbBtn.classList.remove('active');
      };

      win.querySelector('.max').onclick = (e) => {
        e.stopPropagation();
        win.classList.toggle('maximized');
      };

      win.querySelector('.close').onclick = (e) => {
        e.stopPropagation();
        win.remove();
        delete openWindows[appId];
        if (tbBtn) tbBtn.classList.remove('running', 'active');
      };

      makeDraggable(win, win.querySelector('.window-header'));
      buildAppContent(appId, win.querySelector('.window-body'));
      focusWindow(appId);
    }
    // Window Dragging
    function makeDraggable(win, handle) {
      let startX = 0, startY = 0, origLeft = 0, origTop = 0;

      handle.addEventListener('mousedown', (e) => {
        if (e.target.closest('.win-btn') || win.classList.contains('maximized')) return;
        startX = e.clientX;
        startY = e.clientY;
        origLeft = win.offsetLeft;
        origTop = win.offsetTop;

        const onMove = (ev) => {
          win.style.left = Math.max(0, origLeft + (ev.clientX - startX)) + 'px';
          win.style.top = Math.max(0, origTop + (ev.clientY - startY)) + 'px';
        };

        const onUp = () => {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
        };

        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      handle.addEventListener('dblclick', (e) => {
        if (!e.target.closest('.win-btn')) win.classList.toggle('maximized');
      });
    }

    // Build App Interiors
    function buildAppContent(appId, container) {
      if (appId === 'notepad') {
        const saved = localStorage.getItem('win11_note') || 'Welcome to WebOS 11 Notepad!\n\nYour notes auto-save locally in your browser.';
        container.innerHTML = `<textarea class="notepad-area" placeholder="Type here...">${saved}</textarea>`;
        container.querySelector('textarea').addEventListener('input', (e) => {
          localStorage.setItem('win11_note', e.target.value);
        });
      }

      if (appId === 'calculator') {
        let expr = '';
        container.innerHTML = `
          <div class="calc-display" id="calc-disp">0</div>
          <div class="calc-grid">
            ${['C','(',')','/','7','8','9','*','4','5','6','-','1','2','3','+','0','.','⌫','='].map(k =>
              `<button class="calc-btn ${k === '=' ? 'eq' : ''}" data-key="${k}">${k}</button>`
            ).join('')}
          </div>
        `;
        const disp = container.querySelector('#calc-disp');
        container.querySelectorAll('.calc-btn').forEach(btn => {
          btn.onclick = () => {
            const k = btn.dataset.key;
            if (k === 'C') {
              expr = '';
              disp.textContent = '0';
            } else if (k === '⌫') {
              expr = expr.slice(0, -1);
              disp.textContent = expr || '0';
            } else if (k === '=') {
              try {
                const res = Function('"use strict";return (' + expr + ')')();
                expr = String(Number.isFinite(res) ? res : 'Error');
                disp.textContent = expr;
                if (expr === 'Error') expr = '';
              } catch {
                disp.textContent = 'Error';
                expr = '';
              }
            } else {
              expr += k;
              disp.textContent = expr;
            }
          };
        });
      }

      if (appId === 'explorer') {
        const folders = {
          Desktop: [
            { name: 'This PC', icon: '💻', app: 'explorer' },
            { name: 'Notes.txt', icon: '📝', app: 'notepad' },
            { name: 'Calculator', icon: '🧮', app: 'calculator' }
          ],
          Documents: [
            { name: 'Project_Plan.txt', icon: '📄', app: 'notepad' },
            { name: 'Budget_2026.xlsx', icon: '📊', app: 'calculator' }
          ],
          Pictures: [
            { name: 'Bloom_Blue.jpg', icon: '🖼️', app: 'settings' },
            { name: 'Sunset_Glow.jpg', icon: '🌅', app: 'settings' }
          ]
        };

        container.innerHTML = `
          <div class="explorer-layout">
            <div class="explorer-sidebar">
              ${Object.keys(folders).map((f, i) =>
                `<div class="explorer-nav ${i === 0 ? 'active' : ''}" data-folder="${f}">📂 ${f}</div>`
              ).join('')}
            </div>
            <div class="explorer-files" id="exp-files"></div>
          </div>
        `;

        const filesPane = container.querySelector('#exp-files');
        const renderFolder = (name) => {
          filesPane.innerHTML = folders[name].map(item => `
            <div class="file-item" data-launch="${item.app}">
              <div class="f-icon">${item.icon}</div>
              <span>${item.name}</span>
            </div>
          `).join('');
          filesPane.querySelectorAll('.file-item').forEach(el => {
            el.ondblclick = () => openApp(el.dataset.launch);
          });
        };

        renderFolder('Desktop');
        container.querySelectorAll('.explorer-nav').forEach(nav => {
          nav.onclick = () => {
            container.querySelectorAll('.explorer-nav').forEach(n => n.classList.remove('active'));
            nav.classList.add('active');
            renderFolder(nav.dataset.folder);
          };
        });
      }

      if (appId === 'settings') {
        const themes = [
          { name: 'WebOS 11 Bloom', bg: 'radial-gradient(circle at 50% 45%, #3b82f6 0%, #1d4ed8 35%, #1e1b4b 75%, #090d16 100%)' },
          { name: 'Emerald Glow', bg: 'radial-gradient(circle at 50% 45%, #10b981 0%, #047857 40%, #06281e 85%)' },
          { name: 'Sunset Purple', bg: 'radial-gradient(circle at 50% 45%, #a855f7 0%, #6b21a8 40%, #170a29 85%)' },
          { name: 'Midnight Slate', bg: 'radial-gradient(circle at 50% 45%, #475569 0%, #1e293b 45%, #090d16 90%)' }
        ];

        container.innerHTML = `
          <div style="padding:20px;">
            <h3 style="font-size:16px;margin-bottom:6px;">Personalization</h3>
            <p style="font-size:12.5px;color:var(--text-muted);margin-bottom:16px;">Select a desktop background theme</p>
            <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">
              ${themes.map((t, idx) => `
                <div class="theme-card" data-idx="${idx}" style="border:1px solid var(--glass-border);border-radius:8px;padding:10px;cursor:pointer;background:rgba(255,255,255,0.04);">
                  <div style="height:64px;border-radius:6px;background:${t.bg};margin-bottom:8px;"></div>
                  <div style="font-size:12.5px;">${t.name}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        container.querySelectorAll('.theme-card').forEach(card => {
          card.onclick = () => {
            document.documentElement.style.setProperty('--bg-wallpaper', themes[card.dataset.idx].bg);
          };
        });
      }
    }

    // Desktop Icons, Taskbar Icons & Context Menu Events
    document.querySelectorAll('.desktop-icon').forEach(icon => {
      icon.addEventListener('dblclick', () => openApp(icon.dataset.app));
    });

    document.querySelectorAll('.tb-icon[data-app]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.app;
        const win = openWindows[id];
        if (!win) {
          openApp(id);
        } else if (win.style.display === 'none') {
          focusWindow(id);
        } else if (btn.classList.contains('active')) {
          win.style.display = 'none';
          btn.classList.remove('active');
        } else {
          focusWindow(id);
        }
      });
    });

    desktop.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      toggleStart(false);
      contextMenu.style.left = Math.min(e.clientX, window.innerWidth - 200) + 'px';
      contextMenu.style.top = Math.min(e.clientY, window.innerHeight - 180) + 'px';
      contextMenu.style.display = 'block';
    });

    document.querySelectorAll('.ctx-item').forEach(item => {
      item.addEventListener('click', () => {
        contextMenu.style.display = 'none';
        const act = item.dataset.action;
        if (act === 'refresh') {
          desktop.style.opacity = '0.8';
          setTimeout(() => desktop.style.opacity = '1', 100);
        } else {
          openApp(act);
        }
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#start-menu') && !e.target.closest('#start-btn') && !e.target.closest('#search-btn')) {
        toggleStart(false);
      }
      if (!e.target.closest('#context-menu')) {
        contextMenu.style.display = 'none';
      }
    });

    document.getElementById('power-btn').addEventListener('click', () => {
      Object.keys(openWindows).forEach(id => {
        openWindows[id].remove();
        delete openWindows[id];
      });
      document.querySelectorAll('.tb-icon[data-app]').forEach(b => b.classList.remove('running', 'active'));
      toggleStart(false);
    });

    // Live Clock
    function updateClock() {
      const now = new Date();
      document.getElementById('clock-time').textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      document.getElementById('clock-date').textContent = now.toLocaleDateString();
    }
    updateClock();
    setInterval(updateClock, 1000);