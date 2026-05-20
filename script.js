/* ══════════════════════════════════════════════
   NOVA AI — Voice Assistant JavaScript
   🚀 FAST Edition — All Voice Commands Working
   ══════════════════════════════════════════════ */

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;
let isFemale = false;
let voices = [];
let chatStarted = false;

// Upgraded Speech Customization Variables
let selectedVoiceName = null;
let speechRate = 1.0;
let speechPitch = 1.0;
let customSpeechText = null;

// ══════════════════════════════════════════════
// 🌌 SPACE BACKGROUND
// ══════════════════════════════════════════════
function createSpaceBackground() {
    const spaceBg = document.querySelector('.space-bg');
    if (!spaceBg) return;

    const starsLayer = document.createElement('div');
    starsLayer.className = 'stars-layer';
    for (let i = 0; i < 120; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        const size = Math.random() * 3 + 1;
        star.style.width = size + 'px';
        star.style.height = size + 'px';
        star.style.left = Math.random() * 100 + '%';
        star.style.top = Math.random() * 100 + '%';
        star.style.setProperty('--dur', (2 + Math.random() * 4) + 's');
        star.style.animationDelay = Math.random() * 5 + 's';
        starsLayer.appendChild(star);
    }
    spaceBg.appendChild(starsLayer);

    for (let i = 0; i < 3; i++) {
        const ss = document.createElement('div');
        ss.className = 'shooting-star';
        ss.style.setProperty('--dur', (6 + Math.random() * 8) + 's');
        ss.style.setProperty('--delay', (i * 4 + Math.random() * 3) + 's');
        ss.style.setProperty('--top', (5 + Math.random() * 40) + '%');
        spaceBg.appendChild(ss);
    }

    for (let i = 0; i < 20; i++) {
        const p = document.createElement('div');
        p.className = 'cosmic-particle';
        const colors = ['rgba(96,165,250,0.4)', 'rgba(139,92,246,0.4)', 'rgba(34,211,238,0.3)', 'rgba(244,114,182,0.3)'];
        p.style.setProperty('--left', Math.random() * 100 + 'vw');
        p.style.setProperty('--dur', (6 + Math.random() * 8) + 's');
        p.style.setProperty('--delay', Math.random() * 10 + 's');
        p.style.setProperty('--size', (1.5 + Math.random() * 3) + 'px');
        p.style.setProperty('--color', colors[Math.floor(Math.random() * colors.length)]);
        document.body.appendChild(p);
    }
}

// ─── Load Voices ───
function loadVoices() {
    voices = window.speechSynthesis.getVoices();
    const select = document.getElementById('voiceSelect');
    if (!select) return;
    
    // Clear existing
    select.innerHTML = '';
    
    // Populate
    voices.forEach(v => {
        const opt = document.createElement('option');
        opt.value = v.name;
        opt.textContent = `${v.name} (${v.lang})`;
        if (selectedVoiceName && v.name === selectedVoiceName) {
            opt.selected = true;
        } else if (!selectedVoiceName) {
            // Pick default based on flag
            if (isFemale && /samantha|zira|karen|female/i.test(v.name)) {
                opt.selected = true;
                selectedVoiceName = v.name;
            } else if (!isFemale && /david|alex|daniel|male/i.test(v.name)) {
                opt.selected = true;
                selectedVoiceName = v.name;
            }
        }
        select.appendChild(opt);
    });
}
loadVoices();
window.speechSynthesis.onvoiceschanged = loadVoices;

function changeVoiceSelected() {
    const select = document.getElementById('voiceSelect');
    if (select) {
        selectedVoiceName = select.value;
        const voice = voices.find(v => v.name === selectedVoiceName);
        if (voice) {
            isFemale = /samantha|zira|karen|female|hazel|susan|heera/i.test(voice.name);
            const toggle = document.getElementById('voiceToggle');
            const label = document.getElementById('voiceLabel');
            if (isFemale) {
                toggle.classList.add('active');
                label.textContent = '♀ Nova Female';
                label.classList.add('female');
            } else {
                toggle.classList.remove('active');
                label.textContent = '♂ Nova Male';
                label.classList.remove('female');
            }
        }
        speak("Voice updated!");
    }
}

function updateSpeechSettings() {
    const rateInput = document.getElementById('voiceRate');
    const pitchInput = document.getElementById('voicePitch');
    const rateLabel = document.getElementById('rateLabel');
    const pitchLabel = document.getElementById('pitchLabel');
    
    if (rateInput && rateLabel) {
        speechRate = parseFloat(rateInput.value);
        rateLabel.textContent = speechRate.toFixed(1);
    }
    if (pitchInput && pitchLabel) {
        speechPitch = parseFloat(pitchInput.value);
        pitchLabel.textContent = speechPitch.toFixed(1);
    }
}

// ══════════════════════════════════════════════
// TEXT-TO-SPEECH
// ══════════════════════════════════════════════
function speak(text) {
    window.speechSynthesis.cancel();
    if (customSpeechText) {
        text = customSpeechText;
        customSpeechText = null;
    }
    // Strip any HTML tags to prevent speaking raw HTML
    text = text.replace(/<\/?[^>]+(>|$)/g, "");
    const utt = new SpeechSynthesisUtterance(text);
    let v = voices.find(vo => vo.name === selectedVoiceName);
    if (!v) {
        if (isFemale)
            v = voices.find(vo => /samantha|zira|victoria|karen|female/i.test(vo.name)) || voices[1] || voices[0];
        else
            v = voices.find(vo => /david|alex|daniel|mark|male/i.test(vo.name)) || voices[0];
    }
    if (v) utt.voice = v;
    utt.rate = speechRate;
    utt.pitch = speechPitch;
    utt.onstart = () => setUIState('speaking');
    utt.onend = () => setUIState('idle');
    window.speechSynthesis.speak(utt);
}

function playNotificationSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
    } catch(e) {}
}

// ══════════════════════════════════════════════
// WIKIPEDIA API (FREE)
// ══════════════════════════════════════════════
async function fetchWikipedia(query) {
    try {
        const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        return data.extract || null;
    } catch { return null; }
}

// ══════════════════════════════════════════════
// 🚀 OPEN APP FUNCTION — Instant open!
// ══════════════════════════════════════════════
function openApp(url, name, emoji) {
    const win = window.open(url, '_blank');
    if (!win || win.closed || typeof win.closed == 'undefined') {
        // Pop-up blocked!
        return `${emoji} Browser blocked the pop-up for **${name}**.\n\n<a href="${url}" target="_blank" style="display:inline-block; margin-top:8px; padding:8px 16px; background:#3b82f6; color:#fff; text-decoration:none; border-radius:8px; font-weight:bold; border:1px solid #60a5fa;">Click here to open ${name}</a>`;
    }
    return `${emoji} Opening **${name}** for you!`;
}

// ══════════════════════════════════════════════
// LOCAL FILE SERVER API
// ══════════════════════════════════════════════
async function fileServerCommand(action, name, newName = null, isFolder = false) {
    try {
        const body = { action, name };
        if (newName) body.new_name = newName;
        if (isFolder) body.is_folder = true;

        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        return await res.json();
    } catch (e) {
        return { success: false, error: "Local server not running. Start START_NOVA.bat first!" };
    }
}

// ── PC-wide file/folder search ────────────────────────────
async function searchPcFile(name) {
    try {
        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "search", name })
        });
        return await res.json();
    } catch (e) {
        return { success: false, error: "Local server not running. Start START_NOVA.bat first!" };
    }
}

// ══════════════════════════════════════════════
// 🧠 NOVA REPLY ENGINE — FAST, All Commands
// ══════════════════════════════════════════════
async function novaReply(text) {
    const t = text.toLowerCase().trim();

    // ─── Interactive Productivity Task list ───
    if (/^(?:add task|create task)\s+(.+)/.test(t)) {
        const desc = text.match(/^(?:add task|create task)\s+(.+)/i)[1].trim();
        addTask(desc);
        return `✅ Added task: **"${desc}"**\n\n` + renderTasksWidget();
    }
    if (/^(?:show tasks|list tasks|my tasks|to do|view tasks|tasks)$/.test(t)) {
        return `📝 Here is your current task list:\n\n` + renderTasksWidget();
    }
    if (/^(?:complete task|check task|finish task)\s+(.+)/.test(t)) {
        const arg = text.match(/^(?:complete task|check task|finish task)\s+(.+)/i)[1].trim();
        const num = parseInt(arg);
        if (!isNaN(num) && num > 0 && num <= tasks.length) {
            toggleTask(num - 1);
            return `✅ Updated task **#${num}**!\n\n` + renderTasksWidget();
        } else {
            const idx = tasks.findIndex(tk => tk.text.toLowerCase().includes(arg.toLowerCase()));
            if (idx !== -1) {
                toggleTask(idx);
                return `✅ Updated task **"${tasks[idx].text}"**!\n\n` + renderTasksWidget();
            }
        }
        return `❌ Could not find task "**${arg}**" to complete.`;
    }
    if (/^(?:delete task|remove task|clear task)\s+(.+)/.test(t)) {
        const arg = text.match(/^(?:delete task|remove task|clear task)\s+(.+)/i)[1].trim();
        const num = parseInt(arg);
        if (!isNaN(num) && num > 0 && num <= tasks.length) {
            const desc = tasks[num-1].text;
            deleteTask(num - 1);
            return `🗑️ Deleted task **#${num}** ("${desc}")!\n\n` + renderTasksWidget();
        } else {
            const idx = tasks.findIndex(tk => tk.text.toLowerCase().includes(arg.toLowerCase()));
            if (idx !== -1) {
                const desc = tasks[idx].text;
                deleteTask(idx);
                return `🗑️ Deleted task **"${desc}"**!\n\n` + renderTasksWidget();
            }
        }
        return `❌ Could not find task "**${arg}**" to delete.`;
    }

    // ─── Telemetry Process Explorer ───
    if (/^(?:show processes|list processes|list active processes|active processes|check processes|processes)/.test(t)) {
        showToast("🔍 Querying processes...", "success");
        try {
            const res = await fetch("http://localhost:9999/file", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "processes" })
            });
            const data = await res.json();
            if (data.success && data.processes) {
                const pRows = data.processes.map((p, i) => {
                    return `<tr style="border-bottom:1px solid rgba(255,255,255,0.04);">
                        <td style="padding:6px;font-size:12px;color:var(--text);font-weight:600;">${p.name}</td>
                        <td style="padding:6px;font-size:11px;color:var(--text2);text-align:center;">${p.pid}</td>
                        <td style="padding:6px;font-size:11px;color:var(--blue);text-align:right;">${p.memory}</td>
                        <td style="padding:6px;text-align:center;">
                            <button onclick="killProcessClick('${p.pid}', '${p.name}')" style="background:rgba(248,113,113,0.12);color:var(--red);border:1px solid rgba(248,113,113,0.25);border-radius:6px;padding:2px 8px;cursor:pointer;font-size:10px;font-weight:700;box-shadow:0 2px 5px rgba(248,113,113,0.1);">Kill</button>
                         </td>
                     </tr>`;
                }).join('');
                
                const tableHtml = `<div style="background:rgba(99,102,241,0.04);border:1px solid rgba(99,102,241,0.12);padding:14px;border-radius:12px;margin:8px 0;width:100%;overflow-x:auto;">
                    <h4 style="margin:0 0 10px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:var(--purple);display:flex;align-items:center;gap:6px;">🧠 Telemetry Process Explorer</h4>
                    <table style="width:100%;border-collapse:collapse;text-align:left;">
                        <thead>
                            <tr style="border-bottom:1px solid rgba(255,255,255,0.08);color:var(--text2);font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">
                                <th style="padding:4px 6px;">Image Name</th>
                                <th style="padding:4px 6px;text-align:center;">PID</th>
                                <th style="padding:4px 6px;text-align:right;">RAM RSS</th>
                                <th style="padding:4px 6px;text-align:center;">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${pRows}
                        </tbody>
                    </table>
                    <small style="display:block;margin-top:10px;font-size:9px;color:var(--text2);text-align:center;">Method: ${data.method === 'tasklist' ? 'Native Tasklist fallback' : 'PSUtil Telemetry'}</small>
                </div>`;
                return `📊 Here are the top resource-consuming processes:\n\n${tableHtml}`;
            }
            return `❌ Failed to retrieve processes: ${data.error}`;
        } catch(e) {
            return `❌ Local server not running. Start START_NOVA.bat first!`;
        }
    }

    // ─── Network latency checker ───
    if (/^(?:check network|network status|ping google|network latency|ping network|network)/.test(t)) {
        showToast("📡 Testing network...", "success");
        try {
            const res = await fetch("http://localhost:9999/file", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "network" })
            });
            const data = await res.json();
            if (data.success) {
                const statusDot = data.connected ? '🟢 Connected' : '🔴 Disconnected';
                const widgetHtml = `<div style="background:rgba(99,102,241,0.04);border:1px solid rgba(99,102,241,0.12);padding:14px;border-radius:12px;margin:8px 0;width:100%;max-width:300px;">
                    <h4 style="margin:0 0 10px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:var(--cyan);display:flex;align-items:center;gap:6px;">📡 Network Diagnostics</h4>
                    <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;">
                        <div style="display:flex;justify-content:between;gap:8px;"><span style="color:var(--text2);">Status:</span><strong>${statusDot}</strong></div>
                        <div style="display:flex;justify-content:between;gap:8px;"><span style="color:var(--text2);">Local IP:</span><code>${data.local_ip}</code></div>
                        <div style="display:flex;justify-content:between;gap:8px;"><span style="color:var(--text2);">Ping (8.8.8.8):</span><strong style="color:var(--blue);">${data.ping}</strong></div>
                    </div>
                </div>`;
                return `📡 Network diagnostic report:\n\n${widgetHtml}`;
            }
            return `❌ Failed to query network status: ${data.error}`;
        } catch(e) {
            return `❌ Local server not running. Start START_NOVA.bat first!`;
        }
    }

    // ─── Ambient soundscapes ───
    if (/^(?:play rain|play ambient rain|rain sound|rain sounds)/.test(t)) {
        toggleAmbient('rain');
        return `🌧️ **Synthesizing Cosmic Rain soundscapes...** Enjoy focusing!`;
    }
    if (/^(?:play space drone|play cosmic drone|play drone|space drone)/.test(t)) {
        toggleAmbient('drone');
        return `🌌 **Synthesizing Deep Space Drone harmonics...** Relax and focus!`;
    }
    if (/^(?:stop sound|stop ambient|turn off sound|stop noise|quiet|silence)/.test(t)) {
        stopAmbient();
        return `⏹️ Atmospheric sound generators turned off.`;
    }
    // ─── Voice Notes ───
    if (/^(?:save note|take a note|note down|note karo)(?:\s*:|\s+that|\s+saying)?\s+(.+)/i.test(t)) {
        const noteText = t.match(/^(?:save note|take a note|note down|note karo)(?:\s*:|\s+that|\s+saying)?\s+(.+)/i)[1].trim();
        let res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "save_note", text: noteText })
        }).then(r => r.json()).catch(() => ({ success: false, error: "Local server not running" }));
        
        if (res.success) {
            showToast("Note saved to Desktop!", "success");
            return `📝 **Note Saved:** "${noteText}"`;
        }
        return `❌ Failed to save note: ${res.error}`;
    }

    // ─── Voice Reminders ───
    if (/^remind me (?:in\s+)?(\d+)\s*(minute|minutes|min|mins|hour|hours|hr|hrs|second|seconds|sec|secs)\s+to\s+(.+)/i.test(t)) {
        const match = t.match(/^remind me (?:in\s+)?(\d+)\s*(minute|minutes|min|mins|hour|hours|hr|hrs|second|seconds|sec|secs)\s+to\s+(.+)/i);
        const amount = parseInt(match[1]);
        const unit = match[2].toLowerCase();
        const task = match[3].trim();
        
        let ms = amount * 1000;
        if (unit.startsWith('min')) ms *= 60;
        else if (unit.startsWith('h')) ms *= 3600;
        
        if (window.Notification && Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }
        
        setTimeout(() => {
            playNotificationSound();
            speak(`Reminder: ${task}`);
            addMessage(`⏰ **Reminder:** ${task}`, 'nova');
            showToast(`⏰ Reminder: ${task}`, "success");
            if (window.Notification && Notification.permission === "granted") {
                new Notification("Nova Reminder", { body: task, icon: "favicon.ico" });
            }
        }, ms);
        
        return `⏰ I will remind you to **"${task}"** in ${amount} ${unit}.`;
    }

    // ─── Live Weather ───
    if (/(?:what is the weather|what's the weather|weather of|weather in|climate in|how is the weather in)\s*(.*)/i.test(t)) {
        const match = t.match(/(?:what is the weather|what's the weather|weather of|weather in|climate in|how is the weather in)\s*(.*)/i);
        let city = match[1].trim().replace(/\?+$/, '').trim(); // Remove trailing question marks
        const queryCity = city ? encodeURIComponent(city) : "";
        
        try {
            showToast("🌤️ Fetching weather...", "success");
            const res = await fetch(`https://wttr.in/${queryCity}?format=j1`);
            const data = await res.json();
            const temp = data.current_condition[0].temp_C;
            const desc = data.current_condition[0].weatherDesc[0].value;
            const location = data.nearest_area[0].areaName[0].value;
            
            // Update command center if it exists
            const ccWeatherDesc = document.getElementById('cmdWDesc');
            const ccWeatherTemp = document.getElementById('cmdWTemp');
            const ccWeatherCity = document.getElementById('cmdWCity');
            if (ccWeatherDesc && ccWeatherTemp && ccWeatherCity) {
                ccWeatherDesc.textContent = desc;
                ccWeatherTemp.textContent = `${temp}°C`;
                ccWeatherCity.textContent = location.toUpperCase();
            }

            return `🌦️ **Weather in ${location}:**\n\n🌡️ Temperature: ${temp}°C\n☁️ Condition: ${desc}`;
        } catch (e) {
            return `❌ Could not fetch weather right now.`;
        }
    }

    // ─── Google Search by Voice ───
    if (/^(?:google search|search web|search online)\s+(.+)/i.test(t)) {
        const match = t.match(/^(?:google search|search web|search online)\s+(.+)/i);
        if (match) {
            const query = match[1].replace(/^(?:for\s+)/i, '').trim();
            return openApp('https://www.google.com/search?q=' + encodeURIComponent(query), `Google Search`, '🔍');
        }
    }

    // ─── Greetings ───
    if (/^(hello|hi|hey|namaste|hola|yo|sup)/i.test(t))
        return "Hello! 👋 I'm Nova! How can I help you? 🚀";
    if (/your name|who are you|what are you/.test(t))
        return "I'm Nova — your AI assistant! I can open WhatsApp, Instagram, Facebook, ChatGPT, Grok, Gemini, Google Lens, search Wikipedia, open files and more! 🌟";
    if (/how are you|how do you do|kaise ho/.test(t))
        return "I'm great! 😊 Ready to help!";

    // ─── Time & Date ───
    if (/what time|current time|time now|time please|kitne baje|samay|time bata/.test(t))
        return `🕐 Time is **${new Date().toLocaleTimeString()}**`;
    if (/what.*(date|day)|today.*(date|day)|today's date|aaj ki date|date bata/.test(t))
        return `📅 Today is **${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}**`;

    // ─── Jokes ───
    if (/joke|funny|laugh|mazaak|maza/.test(t)) {
        const jokes = [
            "Why don't scientists trust atoms? Because they make up everything! 😄",
            "What do you call a fake noodle? An impasta! 🍝",
            "Why did the scarecrow win an award? Outstanding in his field! 🌾",
            "Why do programmers prefer dark mode? Light attracts bugs! 🐛",
            "Why do astronauts use Linux? Can't open Windows in space! 🚀",
            "What's an astronaut's favorite key? The space bar! ⌨️"
        ];
        return jokes[Math.floor(Math.random() * jokes.length)];
    }

    // ─── Math ───
    if (/calculate|what is \d/.test(t)) {
        try {
            const expr = t.replace(/calculate|what is|what's|equals/gi, '').trim();
            const result = Function('"use strict"; return (' + expr + ')')();
            if (typeof result === 'number' && isFinite(result)) return `🔢 Answer: **${result}**`;
        } catch { }
    }

    // ══════════════════════════════════════════
    //  🌐 ALL APP COMMANDS — FAST OPEN!
    // ══════════════════════════════════════════

    // WhatsApp
    if (/open whatsapp|whatsapp kholo|whatsapp open/.test(t))
        return openApp('https://web.whatsapp.com', 'WhatsApp', '💬');

    // Instagram
    if (/open instagram|instagram kholo|instagram open/.test(t))
        return openApp('https://www.instagram.com', 'Instagram', '📸');

    // Facebook
    if (/open facebook|facebook kholo|facebook open/.test(t))
        return openApp('https://www.facebook.com', 'Facebook', '👥');

    // YouTube
    if (/open youtube|play youtube|youtube kholo|youtube open/.test(t))
        return openApp('https://www.youtube.com', 'YouTube', '▶');

    // ChatGPT
    if (/open (chatgpt|chat gpt)|chatgpt kholo|chatgpt open/.test(t))
        return openApp('https://chat.openai.com', 'ChatGPT', '✦');

    // Grok (xAI)
    if (/open grok|grok kholo|grok open/.test(t))
        return openApp('https://grok.com', 'Grok AI', '🤖');

    // Gemini (Google)
    if (/open gemini|gemini kholo|gemini open/.test(t))
        return openApp('https://gemini.google.com', 'Gemini AI', '💎');

    // Google Lens
    if (/open (google lens|lens)|google lens kholo|lens open/.test(t))
        return openApp('https://lens.google.com', 'Google Lens', '🔍');

    // Google
    if (/open google(?! lens)/.test(t))
        return openApp('https://www.google.com', 'Google', '🔍');

    // Wikipedia
    if (/open wikipedia|open wiki|wikipedia kholo/.test(t))
        return openApp('https://www.wikipedia.org', 'Wikipedia', '📚');

    // GitHub
    if (/open github|github kholo/.test(t))
        return openApp('https://github.com', 'GitHub', '⌘');

    // Twitter / X
    if (/open (twitter|x\.com|x )/i.test(t))
        return openApp('https://x.com', 'X (Twitter)', '🐦');

    // LinkedIn
    if (/open linkedin/.test(t))
        return openApp('https://www.linkedin.com', 'LinkedIn', '💼');

    // Gmail
    if (/open (gmail|email|mail)/.test(t))
        return openApp('https://mail.google.com', 'Gmail', '📧');

    // Spotify
    if (/open spotify/.test(t))
        return openApp('https://open.spotify.com', 'Spotify', '🎵');

    // YouTube Music
    if (/open youtube music|youtube music kholo|play youtube music/.test(t))
        return openApp('https://music.youtube.com', 'YouTube Music', '🎧');

    // Apple Music
    if (/open apple music|apple music kholo/.test(t))
        return openApp('https://music.apple.com', 'Apple Music', '🍎');

    // SoundCloud
    if (/open soundcloud|soundcloud kholo/.test(t))
        return openApp('https://soundcloud.com', 'SoundCloud', '☁️');

    // Amazon Music
    if (/open amazon music|amazon music kholo/.test(t))
        return openApp('https://music.amazon.com', 'Amazon Music', '🛒');

    // JioSaavn
    if (/open jiosaavn|jiosaavn kholo|saavn kholo/.test(t))
        return openApp('https://www.jiosaavn.com', 'JioSaavn', '🎶');

    // Wynk Music
    if (/open wynk|wynk kholo|wynk music/.test(t))
        return openApp('https://wynk.in/music', 'Wynk Music', '🎸');

    // Netflix
    if (/open netflix/.test(t))
        return openApp('https://www.netflix.com', 'Netflix', '🎬');

    // Amazon
    if (/open amazon/.test(t))
        return openApp('https://www.amazon.in', 'Amazon', '🛒');

    // Flipkart
    if (/open flipkart/.test(t))
        return openApp('https://www.flipkart.com', 'Flipkart', '🛍');

    // TikTok
    if (/open tiktok|tiktok kholo|tiktok open/.test(t))
        return openApp('https://www.tiktok.com', 'TikTok', '🎵');

    // Snapchat
    if (/open snapchat|snapchat kholo|snapchat open/.test(t))
        return openApp('https://web.snapchat.com', 'Snapchat', '👻');

    // Pinterest
    if (/open pinterest|pinterest kholo|pinterest open/.test(t))
        return openApp('https://www.pinterest.com', 'Pinterest', '📌');

    // Reddit
    if (/open reddit|reddit kholo|reddit open/.test(t))
        return openApp('https://www.reddit.com', 'Reddit', '🤖');

    // Discord
    if (/open discord|discord kholo|discord open/.test(t))
        return openApp('https://discord.com/app', 'Discord', '🎮');

    // Twitch
    if (/open twitch|twitch kholo|twitch open/.test(t))
        return openApp('https://www.twitch.tv', 'Twitch', '🟣');

    // Threads (Meta)
    if (/open threads|threads kholo|threads open/.test(t))
        return openApp('https://www.threads.net', 'Threads', '🧵');

    // Telegram Web
    if (/open telegram|telegram kholo|telegram open/.test(t))
        return openApp('https://web.telegram.org', 'Telegram', '✈️');

    // Signal
    if (/open signal|signal kholo|signal open/.test(t))
        return openApp('https://signal.org', 'Signal', '🔒');

    // Quora
    if (/open quora|quora kholo|quora open/.test(t))
        return openApp('https://www.quora.com', 'Quora', '❓');

    // Medium
    if (/open medium|medium kholo|medium open/.test(t))
        return openApp('https://medium.com', 'Medium', '📝');

    // Tumblr
    if (/open tumblr|tumblr kholo|tumblr open/.test(t))
        return openApp('https://www.tumblr.com', 'Tumblr', '🔵');

    // Mastodon
    if (/open mastodon|mastodon kholo|mastodon open/.test(t))
        return openApp('https://mastodon.social', 'Mastodon', '🐘');

    // BeReal
    if (/open bereal|be real|bereal kholo/.test(t))
        return openApp('https://bere.al', 'BeReal', '📷');

    // Clubhouse
    if (/open clubhouse|clubhouse kholo|clubhouse open/.test(t))
        return openApp('https://www.clubhouse.com', 'Clubhouse', '🎙️');

    // Koo (Indian Twitter)
    if (/open koo|koo kholo|koo open/.test(t))
        return openApp('https://www.kooapp.com', 'Koo', '🐦');

    // Josh (Short Videos)
    if (/open josh|josh kholo|josh open/.test(t))
        return openApp('https://share.myjosh.in', 'Josh', '🎬');

    // ShareChat
    if (/open sharechat|share chat|sharechat kholo/.test(t))
        return openApp('https://sharechat.com', 'ShareChat', '💬');

    // Meesho
    if (/open meesho|meesho kholo|meesho open/.test(t))
        return openApp('https://www.meesho.com', 'Meesho', '🛍️');

    // Lemon8
    if (/open lemon8|lemon 8|lemon8 kholo/.test(t))
        return openApp('https://www.lemon8-app.com', 'Lemon8', '🍋');

    // Vimeo
    if (/open vimeo|vimeo kholo|vimeo open/.test(t))
        return openApp('https://vimeo.com', 'Vimeo', '🎞️');

    // Dailymotion
    if (/open dailymotion|daily motion|dailymotion kholo/.test(t))
        return openApp('https://www.dailymotion.com', 'Dailymotion', '▶️');

    // ══════════════════════════════════════════
    //  🌐 LOCAL FILE COMMANDS (Desktop)
    // ══════════════════════════════════════════

    // ── Smart Create File (with extension keywords) ──────
    // Supports: "create text file hello", "create pdf file report",
    //           "create word file resume", "create excel file data", etc.
    if (/^create\s+(?!folder)(.+?)\s+file\s+(.+)|^create file\s+(.+)/.test(t)) {
        let name, ext = '';

        const extMatch = t.match(/^create\s+(?!folder\b)(.+?)\s+file\s+(.+)/);
        const simpleMatch = t.match(/^create file\s+(.+)/);

        // Extension keyword → file extension map
        const extMap = {
            'text': '.txt', 'txt': '.txt', 'notepad': '.txt', 'plain': '.txt',
            'pdf': '.pdf',
            'word': '.docx', 'doc': '.docx', 'document': '.docx',
            'excel': '.xlsx', 'sheet': '.xlsx', 'spreadsheet': '.xlsx', 'xls': '.xlsx',
            'powerpoint': '.pptx', 'ppt': '.pptx', 'presentation': '.pptx', 'slide': '.pptx',
            'python': '.py', 'py': '.py',
            'javascript': '.js', 'js': '.js',
            'html': '.html', 'webpage': '.html', 'web': '.html',
            'css': '.css', 'style': '.css',
            'json': '.json',
            'csv': '.csv', 'data': '.csv',
            'image': '.jpg', 'photo': '.jpg', 'jpg': '.jpg', 'jpeg': '.jpeg', 'png': '.png',
            'gif': '.gif', 'bmp': '.bmp',
            'zip': '.zip', 'archive': '.zip',
            'audio': '.mp3', 'mp3': '.mp3', 'music': '.mp3',
            'video': '.mp4', 'mp4': '.mp4',
            'sql': '.sql', 'database': '.sql',
            'xml': '.xml',
            'markdown': '.md', 'md': '.md', 'readme': '.md',
            'batch': '.bat', 'bat': '.bat',
            'java': '.java',
            'cpp': '.cpp', 'c plus plus': '.cpp',
            'c': '.c',
            'log': '.log',
            'ini': '.ini', 'config': '.ini',
        };

        if (extMatch) {
            const keyword = extMatch[1].trim().toLowerCase();
            name = extMatch[2].trim();
            ext = extMap[keyword] || ('.' + keyword); // fallback: use keyword as extension
        } else if (simpleMatch) {
            name = simpleMatch[1].trim();
            // If name already has a dot extension, keep it; otherwise add .txt
            if (!name.includes('.')) ext = '.txt';
        }

        // Don't double-add extension if name already has one
        const finalName = name.includes('.') ? name : (name + ext);

        let res = await fileServerCommand("create", finalName, null, false);
        if (res.success) {
            showToast(`Created file: ${finalName}`, 'success');
            return `✅ Created file **${finalName}** on Desktop!`;
        }
        showToast(`Error: ${res.error}`, 'error');
        return `❌ Error: ${res.error}`;
    }

    if (/^create folder (.+)/.test(t)) {
        let name = t.match(/^create folder (.+)/)[1].trim();
        let res = await fileServerCommand("create", name, null, true);
        if (res.success) {
            showToast(`Created folder: ${name}`, 'success');
            return `✅ Created folder **${name}** on Desktop!`;
        }
        showToast(`Error: ${res.error}`, 'error');
        return `❌ Error: ${res.error}`;
    }

    if (/^delete (?:file\s+|folder\s+)?(.+)/.test(t)) {
        let name = t.match(/^delete (?:file\s+|folder\s+)?(.+)/)[1].trim();
        let res = await fileServerCommand("delete", name);
        if (res.success) {
            showToast(`Deleted: ${name}`, 'success');
            return `🗑️ Deleted **${name}** from Desktop!`;
        }
        showToast(`Error: ${res.error}`, 'error');
        return `❌ Error: ${res.error}`;
    }

    if (/^rename (?:file\s+|folder\s+)?(.+) to (.+)/.test(t)) {
        let match = t.match(/^rename (?:file\s+|folder\s+)?(.+) to (.+)/);
        let oldName = match[1].trim();
        let newName = match[2].trim();
        let res = await fileServerCommand("rename", oldName, newName);
        if (res.success) {
            showToast(`Renamed: ${oldName} to ${newName}`, 'success');
            return `✏️ Renamed **${oldName}** to **${newName}**!`;
        }
        showToast(`Error: ${res.error}`, 'error');
        return `❌ Error: ${res.error}`;
    }

    // ── List files on Desktop ──────────────────────────
    if (/^list (files|folders|all)|show files|what.*desktop/.test(t)) {
        let res = await fileServerCommand("list");
        if (res.success) {
            const items = res.files;
            if (items.length === 0) return `📭 Desktop is empty!`;
            const list = items.map(f => `• ${f}`).join('\n');
            return `📋 **Desktop has ${items.length} items:**\n\n${list}`;
        }
        return `❌ Error: ${res.error}`;
    }

    // ── Find / Search file anywhere on PC ──────────────
    if (/^(find|search for|locate|where is|search)\s+(?:file\s+|folder\s+)?(.+?)(?:\s+on\s+(my\s+)?pc|\.?$)/.test(t)) {
        const m = t.match(/^(find|search for|locate|where is|search)\s+(?:file\s+|folder\s+)?(.+?)(?:\s+on\s+(my\s+)?pc|\.?$)/);
        const query = (m[2] || '').trim();
        if (query.length < 1) return `❌ What do you want to find?`;

        showToast(`🔍 Searching for "${query}"...`, 'success');
        let res = await searchPcFile(query);

        if (!res.success) return `❌ Error: ${res.error}`;
        if (!res.results || res.results.length === 0)
            return `❌ Could not find **"${query}"** anywhere on your PC.`;

        // Build clickable results list
        const items = res.results.map((r, i) => {
            const icon = r.is_dir ? '📁' : '📄';
            const shortPath = r.path.length > 55 ? '...' + r.path.slice(-52) : r.path;
            return `${icon} <button onclick="openFoundFile('${r.path.replace(/\\/g, '\\\\')}')" style="background:rgba(96,165,250,0.15);color:#60a5fa;border:1px solid rgba(96,165,250,0.3);border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px;margin:2px 0;display:inline-block;">${r.name}</button><br><small style="color:rgba(255,255,255,0.4);font-size:10px;">${shortPath}</small>`;
        }).join('<br>');

        return `🔍 Found **${res.results.length}** result(s) for "${query}":\n\n${items}`;
    }

    // ── Open specific file or folder by name ──────────
    if (/^open (?:folder|file)\s+(.+)|^open (.+)$/.test(t)) {
        const m = t.match(/^open (?:folder|file)\s+(.+)|^open (.+)$/);
        let name = (m[1] || m[2]).trim();

        // Skip if it's a generic keyword (no real name given)
        if (/^(file|files|folder|folders|explorer|manager|picker|desktop|my files)$/i.test(name)) {
            // Fall through to generic Desktop opener below
        } else {
            let res = await fileServerCommand("open", name);
            if (res.success) {
                showToast(`Opened: ${name}`, 'success');
                return `📂 Opened **${name}** from Desktop!`;
            }
            // Show proper error — do NOT fall through to Desktop opener
            showToast(`Not found: ${name}`, 'error');
            return `❌ **"${name}"** not found on Desktop!\n\n💡 Say **"list files"** to see what's on your Desktop.`;
        }
    }

    // ── Open Desktop / File Explorer (generic) ───────
    if (/open (desktop|file explorer|explorer)|file manager|my files|files kholo|file kholo/.test(t)) {
        let res = await fileServerCommand("open", ".");
        if (res.success) {
            showToast('Opened Desktop folder', 'success');
            return `📂 Opened **Desktop** folder!`;
        }
        return `📁 Because of browser security, please click below to open your files:\n\n<button onclick="document.getElementById('hiddenFileInput').click()" style="display:inline-block; margin-top:8px; padding:8px 16px; background:#8b5cf6; color:#fff; border:none; border-radius:8px; font-weight:bold; cursor:pointer; box-shadow:0 4px 6px rgba(0,0,0,0.1);">Browse Files</button>`;
    }

    // ─── System Controls ───
    if (/lock pc|lock computer|lock screen|lock my pc/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "system_control", command: "lock" }) });
        return "🔒 PC Locked!";
    }
    if (/sleep pc|sleep computer|put pc to sleep/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "system_control", command: "sleep" }) });
        return "🌙 PC is going to sleep!";
    }
    if (/restart pc|restart computer|reboot/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "system_control", command: "restart" }) });
        return "🔄 Restarting PC!";
    }

    // ─── Close App ───
    if (/^close (.+)/.test(t)) {
        let app = t.match(/^close (.+)/)[1].trim();
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "close_app", app: app }) }).then(r=>r.json());
        if (res.success) return `✅ Closed **${app}**!`;
        return `❌ Could not close ${app}.`;
    }

    // ─── OS Media Controls ───
    if (/system play|system pause|media play|media pause/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "media", command: "playpause" }) });
        return "⏯️ OS Media Play/Pause!";
    }
    if (/next song|next track/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "media", command: "next" }) });
        return "⏭️ Next track!";
    }
    if (/previous song|previous track/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "media", command: "prev" }) });
        return "⏮️ Previous track!";
    }
    if (/volume up|increase volume/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "media", command: "volup" }) });
        return "🔊 Volume up!";
    }
    if (/volume down|decrease volume/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "media", command: "voldown" }) });
        return "🔉 Volume down!";
    }
    if (/mute volume|mute/.test(t) && !/minute/.test(t)) {
        await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "media", command: "mute" }) });
        return "🔇 Volume muted!";
    }

    // ─── Utilities (Screenshot, Trash, Clipboard) ───
    if (/take a screenshot|take screenshot|screenshot/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "utility", command: "screenshot" }) }).then(r=>r.json());
        if (res.success) return "📸 Screenshot saved to Desktop!";
        return `❌ Error: ${res.error}`;
    }
    if (/empty trash|empty recycle bin|clear trash/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "utility", command: "empty_trash" }) }).then(r=>r.json());
        if (res.success) return "🗑️ Trash emptied!";
        return `❌ Error: ${res.error}`;
    }
    if (/read clipboard|what is in my clipboard|read my clipboard/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "utility", command: "clipboard" }) }).then(r=>r.json());
        if (res.success) return `📋 **Clipboard:**\n\n"${res.text}"`;
        return `❌ Error: ${res.error}`;
    }

    // ─── System Status ───
    if (/check battery|battery percentage|battery status/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "status" }) }).then(r=>r.json());
        if (res.success) return `🔋 Battery is at **${res.battery}**`;
        return `❌ Error: ${res.error}`;
    }
    if (/check cpu|cpu usage|how much cpu/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "status" }) }).then(r=>r.json());
        if (res.success) return `🧠 CPU Usage: **${res.cpu}%**`;
        return `❌ Error: ${res.error}`;
    }
    if (/check ram|ram usage|how much ram|memory usage/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "status" }) }).then(r=>r.json());
        if (res.success) return `💾 RAM Usage: **${res.ram}%**`;
        return `❌ Error: ${res.error}`;
    }
    if (/check storage|disk space|how much space|storage left/.test(t)) {
        let res = await fetch("http://localhost:9999/file", { method: "POST", body: JSON.stringify({ action: "status" }) }).then(r=>r.json());
        if (res.success) return `💽 C: Drive is **${res.disk}%** full.`;
        return `❌ Error: ${res.error}`;
    }

    // ─── Timers ───
    if (/set a timer for (\d+) (minute|minutes|second|seconds)/.test(t) || /timer for (\d+) (minute|minutes|second|seconds)/.test(t)) {
        let match = t.match(/timer for (\d+) (minute|minutes|second|seconds)/);
        if (!match) match = t.match(/set a timer for (\d+) (minute|minutes|second|seconds)/);
        let num = parseInt(match[1]);
        let unit = match[2];
        let ms = unit.startsWith('minute') ? num * 60000 : num * 1000;
        
        if (window.Notification && Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }

        setTimeout(() => {
            playNotificationSound();
            speak(`Time is up! Your ${num} ${unit} timer is done.`);
            addMessage(`⏰ **Time is up!** Your ${num} ${unit} timer is done.`, 'nova');
            showToast(`⏰ Timer for ${num} ${unit} finished!`, 'success');
            if (window.Notification && Notification.permission === "granted") {
                new Notification("Nova Timer", { body: `Timer for ${num} ${unit} is done!`, icon: "favicon.ico" });
            }
        }, ms);
        return `⏰ Timer set for **${num} ${unit}**. I will notify you when it's done!`;
    }


    // ─── World News API ───
    if (/latest news world|latest world news|world news|tell me.*world news|what is.*world news/i.test(t)) {
        openCommandCenter();
        try {
            const res = await fetch("http://localhost:9999/file", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "world_news" })
            });
            const data = await res.json();
            
            if (data.success && data.news && data.news.length > 0) {
                const articles = data.news.slice(0, 4); // Get top 4
                
                // Formulate natural voice output text
                const speakingHeadlines = articles.map((art, i) => `Headline ${i + 1}: ${art.title}`).join('. ');
                customSpeechText = `Here is the latest world news. ${speakingHeadlines}`;
                
                // Generate the HTML widget
                const articlesHtml = articles.map((art, idx) => {
                    const relativeTime = art.pubDate ? new Date(art.pubDate).toLocaleDateString() : 'Recent';
                    const sourceBadge = art.source || 'World';
                    return `
                    <div style="display: flex; gap: 12px; align-items: flex-start; padding: 10px 0; border-bottom: ${idx === articles.length - 1 ? 'none' : '1px solid rgba(255, 255, 255, 0.06)'}; transition: all 0.2s;">
                        <div style="width: 50px; height: 50px; border-radius: 8px; background: linear-gradient(135deg, rgba(96, 165, 250, 0.1), rgba(167, 139, 250, 0.2)); border: 1px solid rgba(96, 165, 250, 0.2); display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; box-shadow: 0 0 10px rgba(96, 165, 250, 0.15);">
                            🌍
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <a href="${art.link}" target="_blank" style="color: var(--text); font-size: 12.5px; text-decoration: none; font-weight: 600; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; transition: color 0.2s;" onmouseover="this.style.color='var(--blue)'" onmouseout="this.style.color='var(--text)'">
                                ${art.title}
                            </a>
                            <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
                                <span style="background: rgba(167, 139, 250, 0.12); color: var(--purple); padding: 1px 6px; border-radius: 4px; font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                                    ${sourceBadge}
                                </span>
                                <span style="color: var(--text2); font-size: 9.5px;">
                                    ${relativeTime}
                                </span>
                            </div>
                        </div>
                    </div>`;
                }).join('');

                const widgetHtml = `
                <div style="width: 100%; max-width: 380px; margin-top: 8px; background: rgba(99, 102, 241, 0.03); border: 1px solid rgba(99, 102, 241, 0.12); border-radius: 12px; padding: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);">
                    <h4 style="margin: 0 0 10px; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; color: var(--cyan); display: flex; align-items: center; gap: 6px; font-weight: 700;">
                        🌍 Latest World News
                    </h4>
                    <div style="display: flex; flex-direction: column;">
                        ${articlesHtml}
                    </div>
                    <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.06); text-align: center;">
                        <a href="#" onclick="openCommandCenter(); return false;" style="color: var(--blue); font-size: 11px; text-decoration: none; font-weight: 600; letter-spacing: 0.5px;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">
                            View Full News Feed ➔
                        </a>
                    </div>
                </div>`;

                return `🌍 **Here is the latest world news for you:**\n\n${widgetHtml}`;
            } else {
                return `❌ Failed to fetch world news. Please make sure Nova server is running.`;
            }
        } catch (e) {
            console.error(e);
            return `❌ Network error fetching world news. Please make sure the backend is active.`;
        }
    }

    // ─── News API ───
    if (/tell me the news|what is the news|latest news|headlines/.test(t)) {
        openCommandCenter();
        try {
            const res = await fetch('https://saurav.tech/NewsAPI/top-headlines/category/technology/in.json');
            const data = await res.json();
            
            if (data.status === 'ok' && data.articles && data.articles.length > 0) {
                const articles = data.articles.slice(0, 4); // Get top 4
                
                // Formulate natural voice output text
                const speakingHeadlines = articles.map((art, i) => `Headline ${i + 1}: ${art.title}`).join('. ');
                customSpeechText = `Here is the latest technology news. ${speakingHeadlines}`;
                
                // Generate the HTML widget
                const articlesHtml = articles.map((art, idx) => {
                    const img = art.urlToImage || 'https://via.placeholder.com/60/0a0a2e/60a5fa?text=News';
                    const relativeTime = new Date(art.publishedAt).toLocaleDateString();
                    return `
                    <div style="display: flex; gap: 12px; align-items: flex-start; padding: 10px 0; border-bottom: ${idx === articles.length - 1 ? 'none' : '1px solid rgba(255, 255, 255, 0.06)'}; transition: all 0.2s;">
                        <img src="${img}" style="width: 50px; height: 50px; border-radius: 8px; object-fit: cover; background: rgba(255, 255, 255, 0.05); flex-shrink: 0;" onerror="this.src='https://via.placeholder.com/60/0a0a2e/60a5fa?text=News'">
                        <div style="flex: 1; min-width: 0;">
                            <a href="${art.url}" target="_blank" style="color: var(--text); font-size: 12.5px; text-decoration: none; font-weight: 600; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; transition: color 0.2s;" onmouseover="this.style.color='var(--blue)'" onmouseout="this.style.color='var(--text)'">
                                ${art.title}
                            </a>
                            <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
                                <span style="background: rgba(96, 165, 250, 0.12); color: var(--blue); padding: 1px 6px; border-radius: 4px; font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                                    ${art.source.name}
                                </span>
                                <span style="color: var(--text2); font-size: 9.5px;">
                                    ${relativeTime}
                                </span>
                            </div>
                        </div>
                    </div>`;
                }).join('');

                const widgetHtml = `
                <div style="width: 100%; max-width: 380px; margin-top: 8px; background: rgba(99, 102, 241, 0.03); border: 1px solid rgba(99, 102, 241, 0.12); border-radius: 12px; padding: 12px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);">
                    <h4 style="margin: 0 0 10px; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; color: var(--orange); display: flex; align-items: center; gap: 6px; font-weight: 700;">
                        📰 Latest Tech News
                    </h4>
                    <div style="display: flex; flex-direction: column;">
                        ${articlesHtml}
                    </div>
                    <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.06); text-align: center;">
                        <a href="#" onclick="openCommandCenter(); return false;" style="color: var(--cyan); font-size: 11px; text-decoration: none; font-weight: 600; letter-spacing: 0.5px;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">
                            View Full News Feed ➔
                        </a>
                    </div>
                </div>`;

                return `📰 **Here is the latest technology news for you:**\n\n${widgetHtml}`;
            } else {
                return `❌ Failed to fetch tech news. Please check your network or try again later.`;
            }
        } catch (e) {
            console.error(e);
            return `❌ Network error fetching news. Please try again.`;
        }
    }

    // ─── Brightness Control ───
    if (/set brightness to (\d+)|brightness (\d+)/.test(t)) {
        let match = t.match(/set brightness to (\d+)/) || t.match(/brightness (\d+)/);
        let level = match[1];
        try {
            let res = await fetch("http://localhost:9999/file", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "brightness", level: parseInt(level) })
            });
            let data = await res.json();
            if (data.success) return `☀️ Brightness set to **${level}%**!`;
            return `❌ Error: ${data.error}`;
        } catch (e) {
            return `❌ Local server not running.`;
        }
    }

    // ─── Command Center ───
    if (/open command center|show command center|open dashboard|show dashboard/.test(t)) {
        openCommandCenter();
        return `🌌 **Command Center opened!**`;
    }
    if (/close command center|hide command center|close dashboard|hide dashboard/.test(t)) {
        closeCommandCenter();
        return `✅ Command Center closed.`;
    }

    // ─── Trending Hits (Music Player) ───
    if (/play music|start music|play radio|start radio|play latest song|latest song|latest songs/.test(t)) {
        const audio = document.getElementById('bgAudio');
        if (audio) {
            audio.play().catch(e => console.log('Audio autoplay blocked:', e));
            document.getElementById('musicPlayBtn').textContent = '⏸';
            document.getElementById('musicArt').classList.add('playing');
            openCommandCenter();
            return `🎵 **Starting Latest Trending Hits!**`;
        }
    }
    if (/pause music|stop music|stop radio|pause radio|stop latest song/.test(t)) {
        const audio = document.getElementById('bgAudio');
        if (audio) {
            audio.pause();
            document.getElementById('musicPlayBtn').textContent = '▶';
            document.getElementById('musicArt').classList.remove('playing');
            return `⏸ **Music paused.**`;
        }
    }
    if (/tell me a quote|quote of the day|random quote|give me a quote/.test(t)) {
        try {
            let res = await fetch("https://dummyjson.com/quotes/random");
            let data = await res.json();
            return `💡 "${data.quote}"\n\n— *${data.author}*`;
        } catch {
            return `❌ Couldn't fetch a quote right now.`;
        }
    }

    // ─── Browser Automation (YouTube / Google) ───
    if (/^play (.+) on youtube/.test(t)) {
        let q = t.match(/^play (.+) on youtube/)[1].trim();
        window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, '_blank');
        return `▶️ Searching YouTube for **${q}**...`;
    }
    if (/^search google for (.+)/.test(t)) {
        let q = t.match(/^search google for (.+)/)[1].trim();
        window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, '_blank');
        return `🔍 Searching Google for **${q}**...`;
    }

    // ─── Cancel Shutdown ───
    if (/cancel shutdown|abort shutdown|shutdown cancel|don't shutdown|stop shutdown/.test(t)) {
        closeShutdownModal();
        return "✅ Shutdown **cancelled**!";
    }

    // ─── Shutdown PC ───
    if (/shutdown|shut down|pc band karo|computer off|power off|pc off|band kar|system off/.test(t)) {
        showShutdownConfirm();
        return "⚠️ **Shutdown** confirmation shown!";
    }

    // ─── Wikipedia Search ───
    if (/search wikipedia|wiki search|search wiki/.test(t) || /search (.+) on wikipedia/.test(t)) {
        let query = t.replace(/search wikipedia for|search wiki for|search wikipedia|wiki search|search wiki|wikipedia|search|on wikipedia|for/gi, '').trim();
        if (query.length > 1) {
            const result = await fetchWikipedia(query);
            if (result) return `📚 **${query}**\n\n${result}`;
            return `❌ Nothing found for "${query}". Try different words!`;
        }
    }

    // General search - last resort for "search X"
    if (/^search (.+)/.test(t)) {
        let query = t.replace(/^search\s*/i, '').trim();
        if (query.length > 1) {
            const result = await fetchWikipedia(query);
            if (result) return `📚 **${query}**\n\n${result}`;
            // Fall through to Google search
            window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank');
            return `🔍 Searching Google for "**${query}**"!`;
        }
    }

    // ─── Goodbye ───
    if (/bye|goodbye|see you|good night|alvida/.test(t))
        return "Goodbye! 👋 See you soon! 🌟";
    if (/thank|thanks|thx|shukriya|dhanyavaad/.test(t))
        return "Welcome! 😊";

    // ─── Help ───
    if (/help|what can you do|features|kya kar sakte/.test(t))
        return "🚀 **Nova Commands:**\n\n📱 **Social Media:**\n💬 \"Open WhatsApp\"\n🤖 **AI Tools:**\n✦ \"Open ChatGPT\"\n📁 **Files:** \"Create file notes.txt\" | \"Delete file old.txt\" | \"Rename file a to b\"\n\n⚡ **System:** \"Lock PC\" | \"Sleep PC\" | \"Restart PC\" | \"Shutdown PC\"\n🔊 **Media:** \"Play music\" | \"Next track\" | \"Volume up\" | \"Mute\"\n🧠 **Status:** \"Check battery\" | \"Check CPU\" | \"Check RAM\"\n📸 **Utilities:** \"Take a screenshot\" | \"Empty trash\" | \"Read clipboard\"\n⏰ **Productivity:** \"Set a timer for 5 minutes\" | \"Tell me a quote\" | \"Weather in London\"\n▶️ **Browser:** \"Play Interstellar on YouTube\" | \"Search Google for Python\"\n\nBas bolo, main karunga! 🚀";

    // ─── Default — Smart reply ───
    return `I heard: "${text}"\n\n💡 Try: "Lock PC", "Check CPU", "Take a screenshot", "Play a song on YouTube", "Tell me a quote", "Mute volume"`;
}

// ══════════════════════════════════════════════
// ⚡ SHUTDOWN MODAL
// ══════════════════════════════════════════════
function showShutdownConfirm() {
    const existing = document.getElementById('shutdownModal');
    if (existing) existing.remove();
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'shutdownModal';
    overlay.innerHTML = `
        <div class="modal-box">
            <h3>⚡ Shutdown PC?</h3>
            <p>Are you sure? PC will shut down in <strong>30 seconds</strong>.</p>
            <div class="modal-actions">
                <button class="btn-cancel" onclick="closeShutdownModal()">Cancel</button>
                <button class="btn-confirm" onclick="executeShutdown()">Shutdown</button>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    speak("Are you sure you want to shutdown?");
}

function closeShutdownModal() {
    const m = document.getElementById('shutdownModal');
    if (m) m.remove();
    // Also cancel any pending shutdown via server
    fetch("http://localhost:9999/file", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "shutdown", abort: true })
    }).catch(() => {});
    addMessage("❌ Shutdown cancelled.", 'nova');
    speak("Shutdown cancelled.");
}

async function executeShutdown() {
    const m = document.getElementById('shutdownModal');
    if (m) m.remove();
    try {
        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "shutdown", delay: 30 })
        });
        const data = await res.json();
        if (data.success) {
            addMessage("⚡ **PC shutting down in 30 seconds!**\n\nSay **\"cancel shutdown\"** to abort.", 'nova');
            speak("PC shutting down in 30 seconds. Say cancel shutdown to abort.");
            showToast('⚡ Shutting down in 30s...', 'error');
        } else {
            addMessage(`❌ Shutdown failed: ${data.error}`, 'nova');
        }
    } catch (e) {
        addMessage("❌ Server not running! Start START_NOVA.bat first.", 'nova');
    }
}

// ══════════════════════════════════════════════
// UI STATE & TOASTS
// ══════════════════════════════════════════════
function showToast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:10000;display:flex;flex-direction:column;gap:10px;';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    toast.style.cssText = `background:${isSuccess ? 'rgba(16,185,129,0.95)' : 'rgba(239,68,68,0.95)'};color:#fff;padding:12px 20px;border-radius:12px;font-family:Inter,sans-serif;font-size:14px;font-weight:600;box-shadow:0 10px 25px rgba(0,0,0,0.3);backdrop-filter:blur(10px);transform:translateX(120%);transition:transform 0.4s cubic-bezier(0.34,1.56,0.64,1);display:flex;align-items:center;gap:10px;`;
    
    toast.innerHTML = `<span style="font-size:18px;">${isSuccess ? '✅' : '❌'}</span> <span>${message}</span>`;
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => { toast.style.transform = 'translateX(0)'; }, 10);
    
    // Animate out
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}

function setUIState(mode) {
    const orb = document.getElementById('headerOrb');
    const status = document.getElementById('statusText');
    const micBtn = document.getElementById('micBtn');
    orb.className = 'header-orb';
    status.className = '';
    micBtn.classList.remove('recording');

    if (mode === 'listening') {
        orb.classList.add('listening');
        status.classList.add('listening-st');
        status.textContent = '🎙 Listening...';
        micBtn.classList.add('recording');
    } else if (mode === 'speaking') {
        orb.classList.add('speaking');
        status.classList.add('speaking-st');
        status.textContent = '🔊 Speaking...';
    } else {
        status.textContent = '● Online';
    }
}

// ══════════════════════════════════════════════
// CHAT FUNCTIONS
// ══════════════════════════════════════════════
function hideWelcome() {
    const hero = document.getElementById('welcomeHero');
    if (hero) { hero.style.display = 'none'; chatStarted = true; }
}

function addMessage(text, sender) {
    hideWelcome();
    const area = document.getElementById('chatArea');
    const div = document.createElement('div');
    div.className = `msg ${sender}`;

    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = sender === 'nova' ? 'N' : '👤';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.innerHTML = text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/`(.+?)`/g, '<code style="background:rgba(99,102,241,0.15);padding:2px 6px;border-radius:4px;font-size:12px;">$1</code>')
        .replace(/\n/g, '<br>');

    div.appendChild(avatar);
    div.appendChild(bubble);
    area.appendChild(div);
    area.scrollTop = area.scrollHeight;
    return div;
}

function addTyping() {
    hideWelcome();
    const area = document.getElementById('chatArea');
    const div = document.createElement('div');
    div.className = 'msg nova';
    div.id = 'typingMsg';
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = 'N';
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble typing-indicator';
    bubble.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    div.appendChild(avatar);
    div.appendChild(bubble);
    area.appendChild(div);
    area.scrollTop = area.scrollHeight;
}

function removeTyping() {
    const t = document.getElementById('typingMsg');
    if (t) t.remove();
}

async function sendMessage(text) {
    if (!text.trim()) return;
    addMessage(text, 'user');
    addTyping();
    const reply = await novaReply(text);
    removeTyping();
    addMessage(reply, 'nova');
    speak(reply.replace(/\*\*/g, '').replace(/`(.+?)`/g, '$1').replace(/\n/g, '. '));
}

function sendFromInput() {
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendMessage(text);
}

function clearChat() {
    const area = document.getElementById('chatArea');
    chatStarted = false;
    area.innerHTML = `
    <div class="welcome-hero" id="welcomeHero">
      <div class="welcome-orb-wrap">
        <div class="welcome-ring"></div>
        <div class="welcome-ring"></div>
        <div class="welcome-orb"></div>
      </div>
      <h1>Hello! I'm Nova 🚀</h1>
      <p>Say any command — Open WhatsApp, Instagram, Facebook, ChatGPT, Grok, Gemini, Google Lens, Files & more!</p>
      <div class="suggestion-chips">
        <button class="chip" onclick="sendMessage('Hello Nova!')">👋 Hello</button>
        <button class="chip" onclick="sendMessage('Open WhatsApp')">💬 WhatsApp</button>
        <button class="chip" onclick="sendMessage('Open Instagram')">📸 Instagram</button>
        <button class="chip" onclick="sendMessage('Open ChatGPT')">✦ ChatGPT</button>
        <button class="chip" onclick="sendMessage('Open Grok')">🤖 Grok</button>
        <button class="chip" onclick="sendMessage('Latest News')">📰 Tech News</button>
        <button class="chip" onclick="sendMessage('Latest World News')">🌍 World News</button>
        <button class="chip" onclick="sendMessage('What can you do?')">🚀 All Commands</button>
      </div>
    </div>`;
}

function searchWikipedia() {
    const query = prompt('Wikipedia search topic:');
    if (query) sendMessage(`Search Wikipedia for ${query}`);
}

// ══════════════════════════════════════════════
// VOICE RECOGNITION
// ══════════════════════════════════════════════
function toggleListen() {
    if (!SR) { alert('Use Chrome or Edge for voice!'); return; }
    if (isListening) { recognition && recognition.stop(); return; }

    recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => { isListening = true; setUIState('listening'); };
    recognition.onend = () => {
        isListening = false;
        if (document.getElementById('statusText').textContent.includes('Listening'))
            setUIState('idle');
    };
    recognition.onresult = (e) => {
        let final = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
            if (e.results[i].isFinal) final += e.results[i][0].transcript;
        }
        if (final) { setUIState('idle'); sendMessage(final); }
    };
    recognition.onerror = (e) => {
        isListening = false; setUIState('idle');
        addMessage('⚠ Voice error: ' + e.error, 'nova');
    };
    recognition.start();
}

// ══════════════════════════════════════════════
// VOICE TOGGLE
// ══════════════════════════════════════════════
function switchVoice() {
    isFemale = !isFemale;
    const toggle = document.getElementById('voiceToggle');
    const label = document.getElementById('voiceLabel');
    if (isFemale) {
        toggle.classList.add('active');
        label.textContent = '♀ Nova Female';
        label.classList.add('female');
        const fVoice = voices.find(v => /samantha|zira|karen|female/i.test(v.name));
        if (fVoice) selectedVoiceName = fVoice.name;
    } else {
        toggle.classList.remove('active');
        label.textContent = '♂ Nova Male';
        label.classList.remove('female');
        const mVoice = voices.find(v => /david|alex|daniel|male/i.test(v.name));
        if (mVoice) selectedVoiceName = mVoice.name;
    }
    
    const select = document.getElementById('voiceSelect');
    if (select && selectedVoiceName) {
        select.value = selectedVoiceName;
    }
    
    speak(isFemale ? "Female voice active!" : "Male voice active!");
}

// ══════════════════════════════════════════════
// SIDEBAR
// ══════════════════════════════════════════════
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('sidebarOverlay').classList.toggle('show');
}
function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('show');
}

// ── Open a file/folder by its full absolute path ──────
async function openFoundFile(fullPath) {
    try {
        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "open_path", path: fullPath })
        });
        const data = await res.json();
        if (data.success) {
            showToast(`Opened: ${fullPath.split('\\').pop()}`, 'success');
            addMessage(`📂 Opened **${fullPath.split('\\').pop()}**!`, 'nova');
        } else {
            showToast(`Error: ${data.error}`, 'error');
        }
    } catch (e) {
        showToast('Server not running!', 'error');
    }
}

// ─── Init ───
// ─── System Status Loop ───
async function startSystemStatusLoop() {
    await querySystemStatus();
    setInterval(querySystemStatus, 4000);
}

async function querySystemStatus() {
    try {
        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "status" })
        });
        const data = await res.json();
        if (data.success) {
            updateDashboardGauge('cpuDial', 'cpuVal', data.cpu);
            updateDashboardGauge('ramDial', 'ramVal', data.ram);
            updateDashboardGauge('diskDial', 'diskVal', data.disk);
            
            const batSpan = document.getElementById('batVal');
            const batDial = document.getElementById('batDial');
            if (batSpan && batDial) {
                const percentMatch = data.battery.match(/(\d+)%/);
                const pct = percentMatch ? parseInt(percentMatch[1]) : 100;
                batSpan.textContent = data.battery === 'Unknown' ? '--' : data.battery;
                batDial.style.setProperty('--value', pct);
                
                let color = '#34d399'; 
                if (pct < 20) color = '#f87171'; 
                else if (pct < 50) color = '#fb923c'; 
                batDial.style.setProperty('--color', color);
            }
        }
    } catch(e) {}
}

function updateDashboardGauge(dialId, valId, value) {
    const dial = document.getElementById(dialId);
    const span = document.getElementById(valId);
    if (!dial || !span) return;
    
    const val = Math.round(value);
    dial.style.setProperty('--value', val);
    span.textContent = val + '%';
    
    let color = 'var(--blue)';
    if (dialId === 'ramDial') color = 'var(--purple)';
    if (dialId === 'diskDial') color = 'var(--cyan)';
    
    if (val > 85) {
        color = 'var(--red)';
    }
    dial.style.setProperty('--color', color);
}

// ─── Web Audio Focus Synthesizer Engine ───
let audioCtx = null;
let ambientRainNode = null;
let ambientDroneNodes = [];
let ambientType = null; 

function stopAmbient() {
    if (ambientRainNode) {
        try { ambientRainNode.stop(); } catch(e){}
        ambientRainNode = null;
    }
    if (ambientDroneNodes && ambientDroneNodes.length > 0) {
        ambientDroneNodes.forEach(node => {
            try { node.stop(); } catch(e){}
        });
        ambientDroneNodes = [];
    }
    if (audioCtx) {
        try { audioCtx.close(); } catch(e){}
        audioCtx = null;
    }
    ambientType = null;
    updateAmbientUI();
}

function updateAmbientUI() {
    const rBtn = document.getElementById('ambRain');
    const dBtn = document.getElementById('ambDrone');
    const vis = document.getElementById('audioVisualizer');
    
    if (rBtn) rBtn.classList.remove('active');
    if (dBtn) dBtn.classList.remove('active');
    if (vis) vis.classList.remove('active');
    
    if (ambientType === 'rain' && rBtn) {
        rBtn.classList.add('active');
        if (vis) vis.classList.add('active');
    } else if (ambientType === 'drone' && dBtn) {
        dBtn.classList.add('active');
        if (vis) vis.classList.add('active');
    }
}

function toggleAmbient(type) {
    if (type === 'stop') {
        stopAmbient();
        return;
    }
    if (ambientType === type) {
        stopAmbient();
        return;
    }
    stopAmbient();
    ambientType = type;
    
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        if (type === 'rain') {
            const bufferSize = 2 * audioCtx.sampleRate;
            const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
            
            const noiseSource = audioCtx.createBufferSource();
            noiseSource.buffer = noiseBuffer;
            noiseSource.loop = true;
            
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(450, audioCtx.currentTime);
            
            const lfo = audioCtx.createOscillator();
            lfo.frequency.setValueAtTime(0.08, audioCtx.currentTime);
            const lfoGain = audioCtx.createGain();
            lfoGain.gain.setValueAtTime(150, audioCtx.currentTime);
            
            lfo.connect(lfoGain);
            lfoGain.connect(filter.frequency);
            
            const mainGain = audioCtx.createGain();
            mainGain.gain.setValueAtTime(0.25, audioCtx.currentTime);
            
            noiseSource.connect(filter);
            filter.connect(mainGain);
            mainGain.connect(audioCtx.destination);
            
            lfo.start();
            noiseSource.start();
            
            ambientRainNode = noiseSource;
            ambientDroneNodes.push(lfo); 
        } else if (type === 'drone') {
            const freqs = [55, 82.5, 110]; 
            const mainGain = audioCtx.createGain();
            mainGain.gain.setValueAtTime(0.18, audioCtx.currentTime);
            mainGain.connect(audioCtx.destination);
            
            freqs.forEach(f => {
                const osc = audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(f, audioCtx.currentTime);
                
                const filter = audioCtx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(150, audioCtx.currentTime);
                
                const lfo = audioCtx.createOscillator();
                lfo.frequency.setValueAtTime(0.05 + Math.random()*0.05, audioCtx.currentTime);
                const lfoGain = audioCtx.createGain();
                lfoGain.gain.setValueAtTime(0.03, audioCtx.currentTime);
                
                lfo.connect(lfoGain);
                
                osc.connect(filter);
                filter.connect(mainGain);
                
                osc.start();
                lfo.start();
                ambientDroneNodes.push(osc);
                ambientDroneNodes.push(lfo);
            });
        }
    } catch (e) {
        console.error("Audio Context failed", e);
        ambientType = null;
    }
    updateAmbientUI();
}

// ─── Reactive To-Do list client engine ───
let tasks = JSON.parse(localStorage.getItem('nova_tasks')) || [];

function saveTasks() {
    localStorage.setItem('nova_tasks', JSON.stringify(tasks));
}

function addTask(desc) {
    tasks.push({ text: desc, completed: false });
    saveTasks();
    showToast(`Task added: "${desc}"`, 'success');
}

function toggleTask(index) {
    if (tasks[index]) {
        tasks[index].completed = !tasks[index].completed;
        saveTasks();
        showToast(tasks[index].completed ? 'Task completed!' : 'Task incomplete', 'success');
    }
}

function deleteTask(index) {
    if (tasks[index]) {
        const desc = tasks[index].text;
        tasks.splice(index, 1);
        saveTasks();
        showToast(`Deleted task: "${desc}"`, 'success');
    }
}

function renderTasksWidget() {
    if (tasks.length === 0) {
        return `<div style="background:rgba(99,102,241,0.03);border:1px solid rgba(99,102,241,0.12);padding:14px;border-radius:12px;margin:8px 0;text-align:center;width:100%;max-width:300px;">
            <span style="font-size:24px;">📝</span>
            <p style="margin-top:6px;font-size:12px;color:var(--text2);">Your To-Do list is clear! Say <strong>"add task [task]"</strong> to begin.</p>
        </div>`;
    }
    
    const listHtml = tasks.map((t, i) => {
        const checkIcon = t.completed ? '✅' : '⬜';
        const textStyle = t.completed ? 'text-decoration:line-through;opacity:0.5;' : '';
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.04);">
            <div style="display:flex;align-items:center;gap:8px;flex:1;cursor:pointer;" onclick="toggleTaskClick(${i})">
                <span style="font-size:14px;cursor:pointer;">${checkIcon}</span>
                <span style="font-size:12.5px;${textStyle}">${t.text}</span>
            </div>
            <button onclick="deleteTaskClick(${i})" style="background:transparent;border:none;color:var(--red);cursor:pointer;font-size:12px;padding:2px 6px;">🗑️</button>
        </div>`;
    }).join('');
    
    return `<div style="background:rgba(99,102,241,0.03);border:1px solid rgba(99,102,241,0.12);padding:14px;border-radius:12px;margin:8px 0;width:100%;max-width:300px;">
        <h4 style="margin:0 0 10px;font-size:13px;letter-spacing:1px;text-transform:uppercase;color:var(--blue);display:flex;align-items:center;gap:6px;">📝 To-Do Cockpit</h4>
        <div style="display:flex;flex-direction:column;gap:2px;">
            ${listHtml}
        </div>
        <small style="display:block;margin-top:8px;font-size:9px;color:var(--text2);text-align:center;">Say <strong>"add task [X]"</strong> or click items to update!</small>
    </div>`;
}

window.toggleTaskClick = (i) => {
    toggleTask(i);
    const bubbles = document.querySelectorAll('.msg-bubble');
    bubbles.forEach(b => {
        if (b.innerHTML.includes('To-Do Cockpit')) {
            b.innerHTML = renderTasksWidget();
        }
    });
};

window.deleteTaskClick = (i) => {
    deleteTask(i);
    const bubbles = document.querySelectorAll('.msg-bubble');
    bubbles.forEach(b => {
        if (b.innerHTML.includes('To-Do Cockpit')) {
            b.innerHTML = renderTasksWidget();
        }
    });
};

window.killProcessClick = async (pid, name) => {
    showToast(`Terminating ${name}...`, 'error');
    try {
        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "close_app", pid: pid })
        });
        const data = await res.json();
        if (data.success) {
            showToast(`Successfully terminated ${name}`, 'success');
            const bubbles = document.querySelectorAll('.msg-bubble');
            if (bubbles.length > 0) {
                const lastBubble = bubbles[bubbles.length - 1];
                if (lastBubble.innerHTML.includes('Telemetry Process Explorer')) {
                    const reply = await novaReply("show processes");
                    lastBubble.innerHTML = reply.replace("📊 Here are the top resource-consuming processes:\n\n", "");
                }
            }
        } else {
            showToast(`Failed: ${data.error}`, 'error');
        }
    } catch(e) {
        showToast('Connection failed', 'error');
    }
};

// ══════════════════════════════════════════════
// COMMAND CENTER LOGIC
// ══════════════════════════════════════════════
function openCommandCenter() {
    const cc = document.getElementById('cmdCenter');
    if (cc) cc.classList.add('open');
    fetchNews();
    fetchHardwareInfo();
    
    // Auto fetch weather for a default location if not set
    const ccWeatherTemp = document.getElementById('cmdWTemp');
    if (ccWeatherTemp && ccWeatherTemp.textContent === '--°') {
        novaReply('weather in New York'); // Silent fetch basically
    }
}

function closeCommandCenter() {
    const cc = document.getElementById('cmdCenter');
    if (cc) cc.classList.remove('open');
}

function toggleMusicPlayer() {
    const audio = document.getElementById('bgAudio');
    const btn = document.getElementById('musicPlayBtn');
    const art = document.getElementById('musicArt');
    if (!audio) return;

    if (audio.paused) {
        audio.play();
        btn.textContent = '⏸';
        art.classList.add('playing');
    } else {
        audio.pause();
        btn.textContent = '▶';
        art.classList.remove('playing');
    }
}

async function fetchNews() {
    const worldList = document.getElementById('cmdWorldNewsList');
    const techList = document.getElementById('cmdTechNewsList');
    
    // 1. Fetch World News if list exists
    if (worldList) {
        const isFetching = worldList.innerHTML.includes('Fetching') || worldList.children.length <= 1;
        if (isFetching) {
            try {
                const res = await fetch("http://localhost:9999/file", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "world_news" })
                });
                const data = await res.json();
                if (data.success && data.news && data.news.length > 0) {
                    const articles = data.news.slice(0, 4);
                    worldList.innerHTML = articles.map(art => {
                        const relativeTime = art.pubDate ? new Date(art.pubDate).toLocaleDateString() : 'Recent';
                        const source = art.source || 'World';
                        return `<div class="news-item">
                            <div class="news-img" style="display: flex; align-items: center; justify-content: center; font-size: 24px; background: linear-gradient(135deg, rgba(96, 165, 250, 0.1), rgba(167, 139, 250, 0.2)); border: 1px solid rgba(96, 165, 250, 0.2); box-shadow: 0 0 10px rgba(96, 165, 250, 0.15); flex-shrink: 0;">
                                🌍
                            </div>
                            <div class="news-text">
                                <a href="${art.link}" target="_blank" title="${art.title}">${art.title}</a>
                                <small>${source} • ${relativeTime}</small>
                            </div>
                        </div>`;
                    }).join('');
                } else {
                    worldList.innerHTML = '<p style="font-size:12px;color:var(--text2);">Failed to load world news.</p>';
                }
            } catch (e) {
                console.error(e);
                worldList.innerHTML = '<p style="font-size:12px;color:var(--red);">Network error fetching world news.</p>';
            }
        }
    }

    // 2. Fetch Tech News if list exists
    if (techList) {
        const isFetching = techList.innerHTML.includes('Fetching') || techList.children.length <= 1;
        if (isFetching) {
            try {
                // Free mock NewsAPI (saurav.tech)
                const res = await fetch('https://saurav.tech/NewsAPI/top-headlines/category/technology/in.json');
                const data = await res.json();
                
                if (data.status === 'ok' && data.articles) {
                    const articles = data.articles.slice(0, 4); // Get top 4
                    techList.innerHTML = articles.map(art => {
                        const img = art.urlToImage || 'https://via.placeholder.com/60/0a0a2e/60a5fa?text=News';
                        return `<div class="news-item">
                            <img src="${img}" class="news-img" alt="News Image" onerror="this.src='https://via.placeholder.com/60/0a0a2e/60a5fa?text=News'">
                            <div class="news-text">
                                <a href="${art.url}" target="_blank" title="${art.title}">${art.title}</a>
                                <small>${art.source.name} • ${new Date(art.publishedAt).toLocaleDateString()}</small>
                            </div>
                        </div>`;
                    }).join('');
                } else {
                    techList.innerHTML = '<p style="font-size:12px;color:var(--text2);">Failed to load tech news.</p>';
                }
            } catch (e) {
                console.error(e);
                techList.innerHTML = '<p style="font-size:12px;color:var(--red);">Network error fetching tech news.</p>';
            }
        }
    }
}

async function fetchHardwareInfo() {
    const osEl = document.getElementById('cmdOsInfo');
    const cpuEl = document.getElementById('cmdCpuInfo');
    const gpuEl = document.getElementById('cmdGpuInfo');
    
    // Check if already loaded
    if (osEl.textContent !== 'Loading...') return;
    
    try {
        const res = await fetch("http://localhost:9999/file", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "sys_info" })
        });
        const data = await res.json();
        if (data.success) {
            osEl.textContent = data.os || 'Unknown OS';
            cpuEl.textContent = data.cpu || 'Unknown CPU';
            gpuEl.textContent = data.gpu || 'Unknown GPU';
        } else {
            osEl.textContent = 'Unavailable';
            cpuEl.textContent = 'Unavailable';
            gpuEl.textContent = 'Unavailable';
        }
    } catch (e) {
        osEl.textContent = 'Server Offline';
        cpuEl.textContent = 'Server Offline';
        gpuEl.textContent = 'Server Offline';
    }
}

// ─── Init ───
document.addEventListener('DOMContentLoaded', () => { 
    createSpaceBackground(); 
    loadVoices();
    startSystemStatusLoop();
    
    // Add hidden file input for the "open file" command
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.id = 'hiddenFileInput';
    fileInput.style.display = 'none';
    fileInput.multiple = true;
    document.body.appendChild(fileInput);
    fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
            const names = files.map(f => f.name).join(', ');
            addMessage(`📄 Files: **${names}**`, 'nova');
            speak(`You selected ${files.length} file${files.length > 1 ? 's' : ''}`);
        }
    });
});
